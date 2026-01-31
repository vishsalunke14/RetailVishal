import * as React from "react";
import { StyleSheet, View, Text, TouchableOpacity, Modal, Animated, Easing, FlatList, ScrollView, Image, ActivityIndicator, Linking, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as IntentLauncher from 'expo-intent-launcher';

import { router, useFocusEffect } from "expo-router";
import { type SaleData } from "../../services/salesStorage";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialIcon from "react-native-vector-icons/MaterialCommunityIcons";
import AddTransactionModal from "./Add_Transaction/AddTransactionModal";
import ShowAllModal from "./Show_All/Show_all-routes";
import { getUserData } from "../../utils/auth";
import { getPurchaseOrders } from "../../services/purchaseOrderService";
import * as FileSystem from "expo-file-system/legacy";
import { sharePDF } from "../Invoice/utils/pdfUtils";
import { getAllTransactions, AllTransactionsListDto } from "../../services/allTransactionService";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

interface HomepageMainProps {
  salesData: SaleData[];
  businessWalletBalance: number;
  businessWalletTotalSales: number;
  creditWalletBalance: number;
  businessName: string;
  businessEmail: string;
  onShowTransactionModal: () => void;
}

type UnifiedTransaction = {
  id: string | number;
  type: string;
  partyName: string;
  amount: number;
  date: string;
  refNo?: string;
  paymentMode?: string;
  balance?: number;
};

const HomepageMain: React.FC<HomepageMainProps> = ({
  salesData,
  businessWalletBalance,
  businessWalletTotalSales,
  creditWalletBalance,
  businessName,
  businessEmail,
  onShowTransactionModal,
}) => {
  const { showAlert } = useAppAlert();
  const [showTransactionModal, setShowTransactionModal] = React.useState(false);
  const [showInvoicePreview, setShowInvoicePreview] = React.useState(false);
  const [selectedSale, setSelectedSale] = React.useState<SaleData | null>(null);
  const [showMoreOptionsModal, setShowMoreOptionsModal] = React.useState(false);
  const [recentTransactions, setRecentTransactions] = React.useState<UnifiedTransaction[]>([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = React.useState(false);
  const [showComingSoon, setShowComingSoon] = React.useState(false);
  const [comingSoonText, setComingSoonText] = React.useState("");

  // Coming Soon Animation
  const animScale = React.useRef(new Animated.Value(0.9)).current;
  const animOpacity = React.useRef(new Animated.Value(0)).current;
  const tick = React.useRef(new Animated.Value(0)).current;
  const pulse = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (showComingSoon) {
      // Start animations when coming soon modal is shown
      animScale.setValue(0.9);
      animOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(animOpacity, { toValue: 1, duration: 300, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
        Animated.spring(animScale, { toValue: 1, useNativeDriver: true }),
      ]).start();

      tick.setValue(0);
      pulse.setValue(0);
      Animated.loop(
        Animated.sequence([
          Animated.timing(tick, { toValue: 1, duration: 350, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(tick, { toValue: 0, duration: 350, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ])
      ).start();
      Animated.loop(
        Animated.timing(pulse, { toValue: 1, duration: 1200, easing: Easing.out(Easing.quad), useNativeDriver: true })
      ).start();
    }
  }, [showComingSoon]);

  const parseCurrency = (value: string): number => {
    const cleaned = value.replace(/[₹,\s]/g, "");
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  };

  const toTaxPercent = (tax: string): number => {
    const cleaned = tax.replace(/[%\s]/g, "");
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  };

  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const buildInvoiceHtml = (sale: SaleData): string => {
    const rows = sale.items
      .map((it) => {
        const qty = parseCurrency(it.quantity || "0");
        const rate = parseCurrency(it.rate || "0");
        const taxPercent = toTaxPercent(it.tax || "0");
        const itemSubtotal = qty * rate;
        const itemTaxAmount = (itemSubtotal * taxPercent) / 100;
        const itemTotal = itemSubtotal + itemTaxAmount;

        return `
        <tr>
          <td style="padding: 2px 0;">
            <div style="font-weight: bold;">${it.itemName}</div>
            <div style="font-size: 10px; color: #666;">${qty} ${it.unit || "pcs"} × ₹${(rate || 0).toFixed(2)}${taxPercent > 0 ? ` + ${taxPercent}%` : ''}</div>
          </td>
          <td style="text-align: right; padding: 2px 0; font-weight: bold;">₹${(itemTotal || 0).toFixed(2)}</td>
        </tr>`;
      })
      .join("");

    const received = sale.paymentMode === "Credit" ? (sale.receivedAmount || "0") : "0";
    const balance = sale.paymentMode === "Credit" ? (sale.balanceDue || "0") : sale.totalAmount;

    // Calculate totals
    let totalTaxAmount = 0;
    sale.items.forEach(item => {
      const quantity = parseCurrency(item.quantity || "0");
      const rate = parseCurrency(item.rate || "0");
      const taxPercent = toTaxPercent(item.tax || "0");
      const itemSubtotal = quantity * rate;

      const itemTaxAmount = (itemSubtotal * taxPercent) / 100;
      totalTaxAmount += itemTaxAmount;
    });
    // Fix: Calculate subtotal from items because sale.totalAmount is actually GrandTotal in the new backend mapping
    const subtotal = sale.items.reduce((sum, item) => {
      const quantity = parseCurrency(item.quantity || "0");
      const rate = parseCurrency(item.rate || "0");
      return sum + (quantity * rate);
    }, 0);
    const grandTotal = subtotal + totalTaxAmount;

    return `<!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta charset="UTF-8" />
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          
          @media screen {
            body { 
              font-family: Arial, sans-serif;
              width: 100%;
              max-width: 300px;
              margin: 0 auto;
              padding: 16px;
              font-size: 12px;
              line-height: 1.4;
              color: #000;
              background: #fff;
            }
          }
          
          @media print {
            @page {
              size: 58mm auto;
              margin: 0;
              padding: 0;
            }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            body { 
              font-family: Arial, sans-serif;
              width: 58mm !important;
              max-width: 58mm !important;
              padding: 8px;
              font-size: 11px;
              line-height: 1.3;
              color: #000;
              background: #fff;
              margin: 0 auto;
              display: block;
            }
            .header { page-break-inside: avoid; page-break-after: avoid; }
            .totals { page-break-inside: avoid; page-break-before: avoid; }
            .footer { page-break-inside: avoid; page-break-before: avoid; }
            table { page-break-inside: avoid; }
          }
          
          body { 
            font-family: Arial, sans-serif;
            width: 100%;
            max-width: 300px;
            margin: 0 auto;
            padding: 16px;
            font-size: 12px;
            line-height: 1.4;
            color: #000;
            background: #fff;
            display: block;
            overflow-x: hidden;
          }
          
          .header { text-align: center; border-bottom: 1px dashed #000; padding-bottom: 8px; margin-bottom: 8px; }
          .business-name { font-size: 16px; font-weight: bold; margin-bottom: 4px; word-wrap: break-word; }
          .business-info { font-size: 10px; color: #333; word-wrap: break-word; }
          .divider { border-top: 1px dashed #000; margin: 8px 0; }
          .section { margin: 6px 0; }
          .section-title { font-weight: bold; font-size: 11px; margin-bottom: 4px; }
          .invoice-info { display: flex; justify-content: space-between; margin: 4px 0; font-size: 11px; flex-wrap: wrap; }
          table { width: 100%; border-collapse: collapse; margin: 8px 0; }
          table td { padding: 4px 0; border-bottom: 1px dashed #ccc; word-wrap: break-word; }
          table td:first-child { width: 60%; }
          table td:last-child { width: 40%; text-align: right; }
          .totals { margin-top: 8px; border-top: 2px solid #000; padding-top: 8px; }
          .total-row { display: flex; justify-content: space-between; margin: 4px 0; font-size: 12px; }
          .total-row.final { font-weight: bold; font-size: 14px; border-top: 1px dashed #000; padding-top: 8px; margin-top: 8px; }
          .footer { text-align: center; margin-top: 12px; font-size: 10px; border-top: 1px dashed #000; padding-top: 8px; }
          .payment-info { margin-top: 8px; padding-top: 8px; border-top: 1px dashed #000; }
          .payment-row { display: flex; justify-content: space-between; margin: 3px 0; font-size: 11px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="business-name">${businessName || "Retail Billing"}</div>
          <div class="business-info">${businessEmail || ""}</div>
        </div>
        <div class="divider"></div>
        <div class="section">
          <div class="section-title">TAX INVOICE</div>
          <div class="invoice-info">
            <span>Invoice #: ${sale.invoiceNumber || "-"}</span>
            <span>Date: ${formatDate(sale.date)}</span>
          </div>
        </div>
        <div class="divider"></div>
        <div class="section">
          <div class="section-title">Bill To:</div>
          <div style="font-size: 11px;">${sale.customerName || "Cash Sale"}</div>
          ${sale.customerPhone ? `<div style="font-size: 10px; color: #666;">Ph: ${sale.customerPhone}</div>` : ''}
          ${sale.customerEmail ? `<div style="font-size: 10px; color: #666;">${sale.customerEmail}</div>` : ''}
        </div>
        <div class="divider"></div>
        <table>
          <thead>
            <tr>
              <td style="font-weight: bold; border-bottom: 2px solid #000;">Item</td>
              <td style="text-align: right; font-weight: bold; border-bottom: 2px solid #000;">Amount</td>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="totals">
          <div class="total-row">
            <span>Subtotal:</span>
            <span>₹${(subtotal || 0).toFixed(2)}</span>
          </div>
          ${totalTaxAmount > 0 ? `
          <div class="total-row">
            <span>Tax:</span>
            <span>₹${(totalTaxAmount || 0).toFixed(2)}</span>
          </div>
          ` : ''}
          <div class="total-row final">
            <span>Total:</span>
            <span>₹${(grandTotal || 0).toFixed(2)}</span>
          </div>
        </div>
        <div class="payment-info">
          ${sale.paymentMode === "Credit" ? `
          <div class="payment-row">
            <span>Received:</span>
            <span>₹${parseCurrency(received).toFixed(2)}</span>
          </div>
          <div class="payment-row" style="font-weight: bold;">
            <span>Balance:</span>
            <span>₹${Math.abs(parseCurrency(balance) || 0).toFixed(2)}</span>
          </div>
          ` : `
          <div class="payment-row" style="font-weight: bold;">
            <span>Payment Mode:</span>
            <span>CASH</span>
          </div>
          `}
        </div>
        <div class="footer">
          <div style="margin-bottom: 4px;">Thank you for your business!</div>
          <div>${new Date().toLocaleString()}</div>
        </div>
      </body>
    </html>`;
  };

  const handleSalePress = (sale: SaleData) => {
    setSelectedSale(sale);
    setShowInvoicePreview(true);
  };

  // Helper function to share PDF via WhatsApp with customer phone number


  /**
   * Opens WhatsApp chat (if phone provided) and shares the generated PDF invoice.
   * Handles both WhatsApp and WhatsApp Business.
   * Works on Android 12+ (scoped storage) and iOS.
   */
  const sharePDFViaWhatsApp = async (fileUri: string, phoneNumber?: string) => {
    try {
      if (Platform.OS === "android") {
        // ✅ Step 1: Verify file exists
        const fileInfo = await FileSystem.getInfoAsync(fileUri);
        if (!fileInfo.exists) {
          showAlert({
            type: 'error',
            title: 'Error',
            message: 'PDF file not found. Please generate again.',
          });
          return;
        }

        // ✅ Step 2: Copy to external shared directory (Downloads)
        const fileName = fileUri.split("/").pop();
        const targetPath = `${FileSystem.documentDirectory}${fileName}`;
        await FileSystem.copyAsync({ from: fileUri, to: targetPath });

        // ✅ Step 3: Convert to content URI
        const contentUri = await FileSystem.getContentUriAsync(targetPath);

        // ✅ Step 4: Clean up phone number (optional)
        let formattedPhone = phoneNumber?.replace(/[^\d]/g, "") || "";
        if (formattedPhone.length === 10) formattedPhone = "91" + formattedPhone;

        // ✅ Step 5: Check WhatsApp / Business availability
        const whatsappPackage = "com.whatsapp";
        const whatsappBusinessPackage = "com.whatsapp.w4b";
        let packageName = whatsappPackage;

        const canOpenWhatsApp = await Linking.canOpenURL("whatsapp://send");
        const canOpenBusiness = await Linking.canOpenURL("whatsapp-business://send");
        if (!canOpenWhatsApp && canOpenBusiness) packageName = whatsappBusinessPackage;
        else if (!canOpenWhatsApp && !canOpenBusiness) {
          showAlert({
            type: 'error',
            title: 'WhatsApp not installed',
            message: 'Please install WhatsApp or WhatsApp Business.',
          });
          return;
        }

        // ✅ Step 6: (Optional) open chat before sending
        if (formattedPhone) {
          const chatUrl = `whatsapp://send?phone=${formattedPhone}`;
          const canChat = await Linking.canOpenURL(chatUrl);
          if (canChat) {
            await Linking.openURL(chatUrl);
            await new Promise((r) => setTimeout(r, 800));
          }
        }

        // ✅ Step 7: Launch intent with granted permission
        await IntentLauncher.startActivityAsync("android.intent.action.SEND", {
          type: "application/pdf",
          packageName,
          flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
          extra: {
            "android.intent.extra.STREAM": contentUri,
            "android.intent.extra.TEXT": "Invoice PDF",
          },
        });

      } else {
        // iOS fallback
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri, {
            mimeType: "application/pdf",
            UTI: "com.adobe.pdf",
            dialogTitle: "Share Invoice PDF",
          });
        } else {
          showAlert({
            type: 'error',
            title: 'Error',
            message: 'Sharing is not available on this device.',
          });
        }
      }
    } catch (error) {
      console.error("❌ Error sharing PDF via WhatsApp:", error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to share PDF via WhatsApp.',
      });
    }
  };



  // Fetch and combine recent transactions
  useFocusEffect(
    React.useCallback(() => {
      const loadRecentTransactions = async () => {
        setIsLoadingTransactions(true);
        try {
          const userData = await getUserData();
          if (!userData?.id) return;

          // Fetch transactions for the current year
          const now = new Date();
          const start = new Date(now.getFullYear(), 0, 1);
          const end = new Date(now.getFullYear(), 11, 31);
          const startDateStr = start.toISOString().split('T')[0];
          const endDateStr = end.toISOString().split('T')[0];

          const response = await getAllTransactions(startDateStr, endDateStr);

          if (response && response.transactions) {
            const mapped: UnifiedTransaction[] = response.transactions.map((t: AllTransactionsListDto) => ({
              id: t.id,
              type: t.paymentMode || 'Transaction',
              partyName: t.partyName,
              amount: t.amount,
              date: t.date,
              refNo: t.id,
              paymentMode: t.paymentMode,
              balance: t.balance
            }));

            // Sort by date descending
            mapped.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

            // Show only 10 most recent
            setRecentTransactions(mapped.slice(0, 10));
          }
        } catch (error) {
          console.error('Error loading recent transactions:', error);
          setRecentTransactions([]);
        } finally {
          setIsLoadingTransactions(false);
        }
      };

      loadRecentTransactions();
    }, [salesData]) // salesData dependency kept as it might update from parent
  );

  const getTransactionIcon = (type: string) => {
    const t = (type || "").toLowerCase();
    if (t.includes('sale') && !t.includes('return')) return "arrow-down-circle";
    if (t.includes('purchase') && !t.includes('return')) return "arrow-up-circle";
    if (t.includes('payment') && t.includes('in')) return "arrow-down-circle";
    if (t.includes('payment') && t.includes('out')) return "arrow-up-circle";
    if (t.includes('expense')) return "arrow-up-circle";
    if (t.includes('return')) return "arrow-undo-circle";
    return "swap-horizontal";
  };

  const getTransactionColor = (type: string) => {
    const t = (type || "").toLowerCase();
    // Money In (Green)
    if ((t.includes('sale') && !t.includes('return')) || (t.includes('payment') && t.includes('in'))) {
      return '#4CAF50';
    }
    // Money Out (Red)
    if (t.includes('purchase') || (t.includes('payment') && t.includes('out')) || t.includes('expense')) {
      return '#D32F2F';
    }
    return '#1976d2'; // Blue default
  };

  const isMoneyIn = (type: string) => {
    const t = (type || "").toLowerCase();
    return (t.includes('sale') && !t.includes('return')) || (t.includes('payment') && t.includes('in'));
  };

  return (
    <>
      {/* Wallet Section */}
      <View style={styles.walletSection}>
        <View style={styles.walletCard}>
          <View style={styles.walletContainer}>
            {/* Business Wallet */}
            <TouchableOpacity
              style={[styles.walletCardItem, { backgroundColor: '#ffffffff' }]}
              onPress={() => {
                router.push({
                  pathname: "/Wallet/top-up",
                  params: { currentBalance: (businessWalletBalance || 0).toString() }
                });
              }}
              activeOpacity={0.7}
            >
              <View style={styles.walletContent}>
                <Ionicons name="wallet" size={20} color="#c6040a" style={styles.walletIcon} />
                <Text style={styles.BusinessWalletAmount}>
                  ₹ {(businessWalletBalance || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </Text>
              </View>
              <Text style={styles.walletLabel}>Business Wallet</Text>
              <TouchableOpacity
                style={{ position: 'absolute', top: 10, right: 10, padding: 5 }}
                onPress={async (e) => {
                  e.stopPropagation();
                  try {
                    const { getNewWalletBalance } = require('../../services/walletService');
                    const { Alert } = require('react-native');
                    const val = await getNewWalletBalance();
                    Alert.alert("Debug Balance", `API returned:\n${JSON.stringify(val)}`);
                  } catch (err: any) {
                    const { Alert } = require('react-native');
                    Alert.alert("Debug Error", err.message || JSON.stringify(err));
                  }
                }}
              >
                <Ionicons name="refresh-circle" size={20} color="#666" />
              </TouchableOpacity>
            </TouchableOpacity>

            <View style={styles.walletDivider} />

            {/* Credit Wallet */}
            <TouchableOpacity
              style={[styles.walletCardItem, { backgroundColor: '#fcfbfbff' }]}
              onPress={() => {
                router.push("/Loan" as any);
                // setShowComingSoon(true);
                // setComingSoonText("Credit Wallet feature will be available shortly.");
              }}
              activeOpacity={0.7}
            >
              <View style={styles.walletContent}>
                <Ionicons name="card" size={20} color="#c6040a" />
                <Text style={styles.CreditwalletAmount}>
                  <Text style={styles.CreditwalletAmount}>₹</Text> {(creditWalletBalance || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </Text>
              </View>
              <Text style={styles.walletLabel}>Credit Wallet</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.statsContainer}>
            <TouchableOpacity
              style={styles.statItem}
              onPress={() => router.push("/User-pages/AllSales" as any)}
              activeOpacity={0.7}
            >
              <Text style={styles.statNumber}>{(salesData || []).length}</Text>
              <Text style={styles.statLabel}>Total Sales</Text>
            </TouchableOpacity>
            <View style={styles.statDivider} />
            <TouchableOpacity
              style={styles.statItem}
              onPress={() => router.push("/User-pages/HomePage" as any)}
              activeOpacity={0.7}
            >
              <Text style={styles.statNumber}>
                ₹ {(businessWalletTotalSales || 0).toFixed(0)}
              </Text>
              <Text style={styles.statLabel}>Total Revenue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Quick Links Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Links</Text>
        <View style={styles.quickLinksContainer}>
          <TouchableOpacity
            style={styles.quickLinkCard}
            onPress={onShowTransactionModal}
            activeOpacity={0.8}
          >
            <View style={[styles.quickLinkIconContainer, { backgroundColor: '#FFF5F5' }]}>
              <Ionicons name="add-circle" size={20} color="#c6040a" />
            </View>
            <Text style={styles.quickLinkText}>Add Txn</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickLinkCard}
            onPress={() => router.push("/Homepage/SaleReport/SaleReport" as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.quickLinkIconContainer, { backgroundColor: '#F0F8FF' }]}>
              <Ionicons name="bar-chart" size={20} color="#4a90a4" />
            </View>
            <Text style={styles.quickLinkText}>Sale Report</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickLinkCard}
            onPress={() => router.push('/Transaction_Settings' as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.quickLinkIconContainer, { backgroundColor: '#F5F5F5' }]}>
              <Ionicons name="settings" size={20} color="#666" />
            </View>
            <Text style={styles.quickLinkText}>Txn Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickLinkCard}
            onPress={() => setShowMoreOptionsModal(true)}
            activeOpacity={0.8}
          >
            <View style={[styles.quickLinkIconContainer, { backgroundColor: '#F0F8FF' }]}>
              <Ionicons name="apps" size={20} color="#4a90a4" />
            </View>
            <Text style={styles.quickLinkText}>Show All</Text>
          </TouchableOpacity>

          {/* Temporary KYC Button for Testing */}
          <TouchableOpacity
            style={styles.quickLinkCard}
            onPress={() => router.push('/KYC/overview')}
            activeOpacity={0.8}
          >
            <View style={[styles.quickLinkIconContainer, { backgroundColor: '#FFF5F5' }]}>
              <Ionicons name="id-card" size={20} color="#c6040a" />
            </View>
            <Text style={styles.quickLinkText}>Complete KYC</Text>
          </TouchableOpacity>
        </View>

      </View>

      {/* Recent Transactions Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
        </View>

        {/* Display recent transactions */}
        {isLoadingTransactions ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#c6040a" />
            <Text style={styles.loadingText}>Loading transactions...</Text>
          </View>
        ) : recentTransactions.length > 0 ? (
          <View style={styles.transactionsListContainer}>
            {recentTransactions.map((txn, index) => {
              const color = getTransactionColor(txn.type);
              const icon = getTransactionIcon(txn.type);
              const moneyIn = isMoneyIn(txn.type);

              // Fix for Price Discrepancy:
              // Backend stores the net amount after 0.5% commission deduction.
              // We reverse this calculation to show the User the original Invoice Amount.
              let displayAmount = txn.amount;
              if (txn.type === 'SALE' || txn.type === 'Sale') {
                displayAmount = txn.amount / 0.995;
              }

              return (
                <TouchableOpacity
                  key={`${txn.type}-${txn.id || 'unknown'}-${index}-${txn.refNo || txn.date || Date.now()}`}
                  style={styles.transactionItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    if (txn.type === 'SALE' || txn.type === 'Sale') {
                      const sale = salesData.find(s => {
                        const matchesId = String(s.id || '') === String(txn.id || '');
                        const matchesInvoice = s.invoiceNumber === txn.id;

                        // If ID is numeric, try numeric comparison too
                        const numericMatch = (s.id && txn.id) ? Number(s.id) === Number(txn.id) : false;

                        return matchesId || matchesInvoice || numericMatch;
                      });
                      if (sale) handleSalePress(sale);
                    }
                  }}
                >
                  <View style={styles.transactionIconWrapper}>
                    <View style={[
                      styles.transactionIconContainer,
                      { backgroundColor: moneyIn ? '#E8F5E9' : '#FFEBEE' }
                    ]}>
                      <Ionicons
                        name={icon as any}
                        size={18}
                        color={color}
                      />
                    </View>
                  </View>
                  <View style={styles.transactionContent}>
                    <Text style={styles.transactionPartyName} numberOfLines={1}>
                      {txn.partyName}
                    </Text>
                    <View style={styles.transactionMeta}>
                      <Text style={[styles.transactionType, { color: color, fontWeight: '600', fontSize: 10 }]}>
                        {txn.type}
                      </Text>
                      <Text style={styles.transactionDate}>
                        • {formatDate(txn.date)}
                      </Text>
                    </View>
                    {txn.refNo && (
                      <Text style={styles.transactionRef} numberOfLines={1}>
                        #{txn.refNo}
                      </Text>
                    )}
                  </View>
                  <View style={styles.transactionAmountWrapper}>
                    <Text style={[
                      styles.transactionAmount,
                      { color: color }
                    ]}>
                      {moneyIn ? '+' : '-'}₹ {(displayAmount || 0).toFixed(2)}
                    </Text>
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>
        ) : (
          <View style={styles.emptyStateCard}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="swap-horizontal-outline" size={48} color="#ccc" />
            </View>
            <Text style={styles.emptyStateText}>No transactions yet</Text>
            <Text style={styles.emptyStateSubtext}>Create your first transaction to see it here</Text>
          </View>
        )}
      </View>

      {/* Recent Sales Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Sales</Text>
          {(salesData || []).length > 0 && (
            <TouchableOpacity
              style={styles.viewAllButton}
              onPress={() => router.push("/User-pages/AllSales" as any)}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>View All</Text>
              <Ionicons name="chevron-forward" size={16} color="#c6040a" />
            </TouchableOpacity>
          )}
        </View>

        {/* Display saved sales data */}
        {(salesData || []).length > 0 ? (
          <View style={styles.itemsListContainer}>
            {(salesData || []).slice(0, 5).map((sale, index) => {
              // Debug: Log sale data for first item
              if (index === 0) {
                console.log('Displaying first sale:', {
                  invoiceNumber: sale.invoiceNumber,
                  customerName: sale.customerName,
                  totalAmount: sale.totalAmount,
                  totalAmountType: typeof sale.totalAmount,
                  parsed: sale.totalAmount ? parseFloat(sale.totalAmount.toString()) : null
                });
              }

              // Calculate display values outside JSX for better performance and debugging
              let displayAmount = "0.00";
              let displayCustomerName = sale.customerName || "Cash Sale";

              try {
                if (sale.totalAmount) {
                  const amount = typeof sale.totalAmount === 'string'
                    ? parseFloat(sale.totalAmount)
                    : Number(sale.totalAmount);
                  if (!isNaN(amount) && amount > 0) {
                    displayAmount = amount.toFixed(2);
                  } else {
                    console.warn('Invalid or zero totalAmount:', sale.invoiceNumber, sale.totalAmount, 'parsed:', amount);
                  }
                } else {
                  console.warn('Sale missing totalAmount:', sale.invoiceNumber);
                }
              } catch (error) {
                console.error('Error processing sale:', error, sale);
              }

              return (
                <TouchableOpacity
                  key={`${sale.id || 'sale'}-${index}-${sale.invoiceNumber || ''}`}
                  style={[
                    styles.saleItem,
                    index === 0 && styles.firstSaleItem
                  ]}
                  activeOpacity={0.7}
                  onPress={() => handleSalePress(sale)}
                >
                  <View style={styles.saleItemLeft}>
                    <View style={[
                      styles.saleIconContainer,
                      { backgroundColor: sale.paymentMode === "Credit" ? '#FFF4E6' : '#E8F5E9' }
                    ]}>
                      <Ionicons
                        name={sale.paymentMode === "Credit" ? "card-outline" : "cash-outline"}
                        size={20}
                        color={sale.paymentMode === "Credit" ? '#FF9800' : '#4CAF50'}
                      />
                    </View>
                    <View style={styles.saleItemDetails}>
                      <Text style={styles.saleItemName} numberOfLines={1}>
                        {displayCustomerName}
                      </Text>
                      <View style={styles.saleItemMeta}>
                        <Text style={styles.saleItemInfo}>
                          {sale.paymentMode === "Credit" ? "Credit Sale" : "Cash Sale"}
                        </Text>
                        <Text style={styles.saleItemDate}>
                          {" "}• {formatDate(sale.date)}
                        </Text>
                      </View>
                      {sale.invoiceNumber && (
                        <Text style={styles.invoiceNumber}>
                          Invoice: {sale.invoiceNumber}
                        </Text>
                      )}
                    </View>
                  </View>
                  <View style={styles.saleItemRight}>
                    <Text style={styles.saleItemAmount} numberOfLines={1}>
                      ₹ {displayAmount}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyStateCard}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="document-outline" size={48} color="#ccc" />
            </View>
            <Text style={styles.emptyStateText}>No sales yet</Text>
            <Text style={styles.emptyStateSubtext}>Create your first sale to see it here</Text>
          </View>
        )}
      </View>

      {/* Transaction Modal */}
      <AddTransactionModal
        visible={showTransactionModal}
        onClose={() => setShowTransactionModal(false)}
      />

      {/* More Options Modal */}
      <ShowAllModal
        visible={showMoreOptionsModal}
        onClose={() => setShowMoreOptionsModal(false)}
      />

      {/* Coming Soon Modal */}
      <Modal visible={showComingSoon} transparent animationType="fade">
        <View style={styles.overlay}>
          <Animated.View style={[styles.modalCard, { opacity: animOpacity, transform: [{ scale: animScale }] }]}>
            <View style={styles.badge}>
              <Animated.View
                style={[styles.pulseRing, {
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
                  transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] }) }],
                }]}
              />
              <Animated.View style={{ transform: [{ rotate: tick.interpolate({ inputRange: [0, 1], outputRange: ['-15deg', '15deg'] }) }] }}>
                <Ionicons name="time" size={22} color="#fff" />
              </Animated.View>
            </View>
            <Text style={styles.modalTitle}>Coming Soon</Text>
            <Text style={styles.modalMessage}>{comingSoonText || "This feature will be available shortly."}</Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setShowComingSoon(false)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      {/* Invoice Preview Modal */}
      <Modal
        visible={showInvoicePreview}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInvoicePreview(false)}
      >
        <SafeAreaView style={styles.invoiceModalOverlay} edges={['top', 'bottom']}>
          <View style={styles.invoiceModalContent}>
            <View style={styles.invoiceModalHeader}>
              <Text style={styles.invoiceModalTitle}>Invoice Preview</Text>
              <TouchableOpacity onPress={() => setShowInvoicePreview(false)}>
                <Ionicons name="close-circle" size={24} color="#c6040a" />
              </TouchableOpacity>
            </View>

            {selectedSale && (
              <>
                <ScrollView
                  style={styles.invoicePreviewScrollView}
                  contentContainerStyle={styles.invoicePreviewScrollContent}
                  showsVerticalScrollIndicator={true}
                >
                  <View style={styles.invoicePreviewContainer}>
                    <WebView
                      source={{ html: buildInvoiceHtml(selectedSale) }}
                      style={styles.invoiceWebView}
                      scrollEnabled={false}
                      showsVerticalScrollIndicator={false}
                      showsHorizontalScrollIndicator={false}
                      originWhitelist={['*']}
                      scalesPageToFit={true}
                      bounces={false}
                    />
                  </View>
                </ScrollView>

                <View style={styles.invoicePreviewActions}>
                  <TouchableOpacity
                    style={[styles.invoicePreviewButton, styles.invoicePdfButton]}
                    onPress={async () => {
                      try {
                        if (!selectedSale) return;
                        const html = buildInvoiceHtml(selectedSale);
                        const file = await Print.printToFileAsync({ html });
                        // Share via WhatsApp with customer phone number
                        await sharePDF(file.uri);
                      } catch (error) {
                        console.error("PDF generation error:", error);
                        showAlert({
                          type: 'error',
                          title: 'Error',
                          message: 'Failed to generate PDF',
                        });
                      }
                    }}
                  >
                    <Ionicons name="share-outline" size={20} color="#fff" />
                    <Text style={styles.invoicePreviewButtonText}>Share PDF</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.invoicePreviewButton, styles.invoicePrintButton]}
                    onPress={async () => {
                      try {
                        if (!selectedSale) return;
                        const html = buildInvoiceHtml(selectedSale);
                        await Print.printAsync({ html });
                      } catch (error) {
                        console.error("Print error:", error);
                        showAlert({
                          type: 'error',
                          title: 'Error',
                          message: 'Failed to print invoice',
                        });
                      }
                    }}
                  >
                    <Ionicons name="print-outline" size={20} color="#fff" />
                    <Text style={styles.invoicePreviewButtonText}>Print</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </SafeAreaView>
      </Modal>

    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  scrollContent: {
    paddingBottom: 200, // Leave room for button & footer
  },
  walletSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  walletCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  walletContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  walletCardItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 8,
  },
  walletContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  walletIcon: {
    marginRight: 5,
  },
  walletDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#E0E0E0",
    marginHorizontal: 16,
  },
  BusinessWalletAmount: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#4CAF50",
  },
  CreditwalletAmount: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#4CAF50",
  },
  walletLabel: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  statsContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
    marginTop: 16,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 8,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#E0E0E0",
    marginHorizontal: 16,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#4CAF50",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  section: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
  },
  quickLinksContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    flexWrap: "wrap",
    marginTop: 12,
    gap: 8,
  },
  quickLinkCard: {
    width: "23%",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderWidth: 1,
    borderColor: "#F5F5F5",
  },
  quickLinkIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  quickLinkText: {
    fontSize: 9,
    color: "#000",
    fontWeight: "500",
    textAlign: "center",
  },
  itemsListContainer: {
    padding: 0,
  },
  saleItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    borderLeftWidth: 3,
    borderLeftColor: "#c6040a",
  },
  firstSaleItem: {
    borderLeftColor: "#28a745",
    shadowOpacity: 0.12,
    elevation: 4,
  },
  saleItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  saleIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  saleItemDetails: {
    flex: 1,
  },
  saleItemName: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 6,
    color: "#000",
  },
  saleItemMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  saleItemInfo: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  saleItemDate: {
    fontSize: 12,
    color: "#999",
  },
  invoiceNumber: {
    fontSize: 11,
    color: "#999",
    marginTop: 2,
  },
  saleItemRight: {
    alignItems: "flex-end",
  },
  saleItemAmount: {
    fontSize: 18,
    fontWeight: "700",
    color: "#28a745",
    marginBottom: 2,
  },
  viewAllButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#FFF5F5",
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#c6040a",
    marginRight: 4,
  },
  emptyStateCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
    marginTop: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#F8F8F8",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 6,
  },
  emptyStateSubtext: {
    fontSize: 13,
    color: "#999",
    textAlign: "center",
  },
  addNewButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#c6040a",
    borderRadius: 28,
    paddingVertical: 14,
    paddingHorizontal: 24,
    position: "absolute",
    bottom: 130,
    alignSelf: "center",
    shadowColor: "#c6040a",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 10,
  },
  addNewText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
    marginLeft: 8,
    letterSpacing: 0.5,
  },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '78%', backgroundColor: '#fff', borderRadius: 14, paddingVertical: 18, paddingHorizontal: 16, alignItems: 'center' },
  badge: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#c6040a', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  pulseRing: { position: 'absolute', width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: 'rgba(255,255,255,0.8)' },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#000', marginTop: 4 },
  modalMessage: { fontSize: 13, color: '#444', textAlign: 'center', marginTop: 6 },
  primaryBtn: { marginTop: 14, backgroundColor: '#1e88e5', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 20 },
  primaryBtnText: { color: '#fff', fontWeight: '700' },
  // Invoice Preview Modal Styles
  invoiceModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  invoiceModalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: '92%',
    flexDirection: 'column',
  },
  invoiceModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  invoiceModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  invoicePreviewScrollView: {
    flex: 1,
  },
  invoicePreviewScrollContent: {
    paddingBottom: 20,
  },
  invoicePreviewContainer: {
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    margin: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
    minHeight: 400,
  },
  invoiceWebView: {
    backgroundColor: 'transparent',
    width: '100%',
    minHeight: 400,
  },
  invoicePreviewActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    backgroundColor: '#fff',
  },
  invoicePreviewButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  invoicePdfButton: {
    backgroundColor: '#2576e0',
  },
  invoicePrintButton: {
    backgroundColor: '#c6040a',
  },
  invoicePreviewButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  // Recent Transactions Styles
  transactionsListContainer: {
    gap: 8,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  transactionIconWrapper: {
    marginRight: 12,
  },
  transactionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionContent: {
    flex: 1,
    marginRight: 8,
  },
  transactionPartyName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  transactionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  transactionType: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  transactionDate: {
    fontSize: 12,
    color: '#999',
    marginLeft: 4,
  },
  transactionRef: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  transactionAmountWrapper: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  transactionAmountSale: {
    color: '#4CAF50',
  },
  transactionAmountPurchase: {
    color: '#1976d2',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginTop: 8,
  },
  loadingText: {
    marginLeft: 12,
    fontSize: 14,
    color: '#666',
  },
  // Coming Soon Badge for Wallet Cards
  comingSoonBadge: {
    backgroundColor: '#E8E8E8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
    alignSelf: 'center',
  },
  comingSoonBadgeText: {
    fontSize: 9,
    color: '#666',
    fontWeight: '600',
  },
});

export default HomepageMain;
