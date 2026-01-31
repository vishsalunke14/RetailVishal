import * as React from "react";
import { StyleSheet, View, Text, TouchableOpacity, Modal, Animated, Easing, FlatList, ScrollView, Image, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import MaterialIcon from "react-native-vector-icons/MaterialCommunityIcons";
import Footer from "../../components/App_Components/Footer";
import Header from "../../components/App_Components/header";
import PartyDetails from "../Party Details/PartyMain";
import HomepageMain from "../Homepage/Homepage_Main";
import { router, useFocusEffect } from "expo-router";
import {
  isAuthenticated,
  getUserData,
  removeToken,
  UserData,
} from "../../utils/auth";
import { getSalesByUser, getSalesWithBills, type SaleData } from "../../services/salesStorage";
import Ionicons from "@expo/vector-icons/Ionicons";
import AddTransactionModal from "../Homepage/Add_Transaction/AddTransactionModal";
import PartyDetailsShowAllModal from "../Party Details/Party_ShowAll/PartyDetailsShowAllModal";
import DashboardHeader from "./Components/DashboardHeader";
import { useWallets } from "./hooks/useWallets";
import { useBillingVoiceRecording } from "../Homepage/hooks/useBillingVoiceRecording";
import { BillingVoiceAssistantModal } from "../Homepage/Components/BillingVoiceAssistantModal";
import MicFloatingButton from "@/components/App_Components/mic";
import Toast from "react-native-toast-message";
import inventoryService from "../../services/inventoryService";
import { useAppAlert } from "../../components/App_Components/AppAlertProvider";
// import ShowAll_bank from "./ShowAll_bank/ShowAll_bank";

const HomePage: React.FC = () => {
  const [loading, setLoading] = React.useState(true);
  const [userData, setUserData] = React.useState<UserData | null>(null);
  const [activeTab, setActiveTab] =
    React.useState<"party" | "homepage">("homepage");
  const [salesData, setSalesData] = React.useState<SaleData[]>([]);
  const [showTransactionModal, setShowTransactionModal] = React.useState(false);
  const [showMoreOptionsModal, setShowMoreOptionsModal] = React.useState(false);
  const [showPartyDetailsShowAllModal, setShowPartyDetailsShowAllModal] = React.useState(false);
  const [comingSoonVisible, setComingSoonVisible] = React.useState(false);
  const [comingSoonText, setComingSoonText] = React.useState("");
  const [showInvoicePreview, setShowInvoicePreview] = React.useState(false);
  const [selectedSale, setSelectedSale] = React.useState<SaleData | null>(null);
  const [businessName, setBusinessName] = React.useState("");
  const [businessEmail, setBusinessEmail] = React.useState("");
  const [inventoryCount, setInventoryCount] = React.useState<number>(0);
  const { businessWalletBalance, businessWalletTotalSales, creditWalletBalance, loadWallets } = useWallets();
  const animScale = React.useRef(new Animated.Value(0.9)).current;
  const animOpacity = React.useRef(new Animated.Value(0)).current;
  const tick = React.useRef(new Animated.Value(0)).current;
  const pulse = React.useRef(new Animated.Value(0)).current;
  const { showAlert } = useAppAlert();

  // Voice billing hook
  const {
    isProcessing,
    isRecording,
    isListening,
    collectedBillingData,
    currentQuestion,
    lastRecognized,
    handleMicPress,
    sendAudioToServer,
  } = useBillingVoiceRecording(() => {
    // Reload sales data after successful voice billing
    if (userData?.id) {
      getSalesWithBills(userData.id.toString()).then(setSalesData);
      loadWallets();
    }
  });

  const showComingSoon = (text: string) => {
    setComingSoonText(text);
    setComingSoonVisible(true);
    animScale.setValue(0.9);
    animOpacity.setValue(0);
    Animated.parallel([
      Animated.timing(animOpacity, { toValue: 1, duration: 180, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      Animated.spring(animScale, { toValue: 1, useNativeDriver: true }),
    ]).start();

    // start ticking clock and pulsing ring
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
  };

  React.useEffect(() => {
    const init = async () => {
      const authed = await isAuthenticated();
      if (!authed) {
        router.replace("/Authentication/LogIn");
        return;
      }
      const ud = await getUserData();
      setUserData(ud || null);

      // Load sales data for the user
      if (ud?.id) {
        const sales = await getSalesWithBills(ud.id.toString());
        console.log('HomePage: Loaded sales data:', {
          count: sales.length,
          firstSale: sales[0] ? {
            invoiceNumber: sales[0].invoiceNumber,
            customerName: sales[0].customerName,
            totalAmount: sales[0].totalAmount,
            totalAmountType: typeof sales[0].totalAmount
          } : null
        });
        setSalesData(sales);
        await loadWallets();

        // Fetch inventory count
        try {
          const inventory = await inventoryService.getInventoryByUser();
          setInventoryCount(inventory?.length || 0);
        } catch (error) {
          console.error("Failed to load inventory count:", error);
        }
      }

      // Load business info (you can fetch this from user profile or settings)
      setBusinessName(ud?.username || "Retail Billing");
      setBusinessEmail(ud?.email || "");

      setLoading(false);
    };
    init();
  }, []);

  // Reload sales data and wallet balance when returning to Homepage
  useFocusEffect(
    React.useCallback(() => {
      const reloadData = async () => {
        if (userData?.id && activeTab === "homepage") {
          const sales = await getSalesWithBills(userData.id.toString());
          setSalesData(sales);

          await loadWallets();

          // Refresh inventory count
          try {
            const inventory = await inventoryService.getInventoryByUser();
            setInventoryCount(inventory?.length || 0);
          } catch (error) {
            console.error("Failed to refresh inventory count:", error);
          }
        }
      };
      reloadData();
    }, [activeTab, userData?.id])
  );

  const handleLogout = async () => {
    await removeToken();
    router.replace("/Authentication/LogIn");
  };

  const handleProfileNavigation = () => {
    router.push("/User-pages/Profile");
  };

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
            <div style="font-size: 10px; color: #666;">${qty} ${it.unit || "pcs"} × ₹${rate.toFixed(2)}${taxPercent > 0 ? ` + ${taxPercent}%` : ''}</div>
          </td>
          <td style="text-align: right; padding: 2px 0; font-weight: bold;">₹${itemTotal.toFixed(2)}</td>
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
    const subtotal = parseCurrency(sale.totalAmount);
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
            <span>₹${subtotal.toFixed(2)}</span>
          </div>
          ${totalTaxAmount > 0 ? `
          <div class="total-row">
            <span>Tax:</span>
            <span>₹${totalTaxAmount.toFixed(2)}</span>
          </div>
          ` : ''}
          <div class="total-row final">
            <span>Total:</span>
            <span>₹${grandTotal.toFixed(2)}</span>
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
            <span>₹${Math.abs(parseCurrency(balance)).toFixed(2)}</span>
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

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["left", "right", "bottom"]}>
        <View
          style={[
            styles.container,
            { justifyContent: "center", alignItems: "center" },
          ]}
        >
          <ActivityIndicator size="large" color="#c6040a" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["left", "right", "bottom"]}>
      {/* header */}
      {/* <DashboardHeader
        title="Dashboard"
        onBack={() => router.back()}
        rightIcon={<Ionicons name="log-out-outline" size={22} color="#000" />}
        onRightPress={handleLogout}
      /> */}
      <Header
        username={userData?.username || "User"}
        onUserPress={handleProfileNavigation}
        onLogout={handleLogout}
      />

      {/* Scrollable Content */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "homepage" && styles.activeTab]}
            onPress={() => setActiveTab("homepage")}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "homepage" && styles.activeTabText,
              ]}
            >
              HomePage
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === "party" && styles.activeTab]}
            onPress={() => setActiveTab("party")}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "party" && styles.activeTabText,
              ]}
            >
              Party Details
            </Text>
          </TouchableOpacity>
        </View>

        {/* Main Content Area */}
        {activeTab === "homepage" ? (
          <HomepageMain
            salesData={salesData}
            businessWalletBalance={businessWalletBalance}
            businessWalletTotalSales={businessWalletTotalSales}
            creditWalletBalance={creditWalletBalance}
            businessName={businessName}
            businessEmail={businessEmail}
            onShowTransactionModal={() => setShowTransactionModal(true)}
          />
        ) : (
          <PartyDetails
            onShowPartyDetailsShowAllModal={() => setShowPartyDetailsShowAllModal(true)}
          />
        )}
      </ScrollView>

      {/* Add Button Based on Active Tab */}
      {activeTab === "homepage" ? (
        <TouchableOpacity
          style={styles.addNewButton}
          onPress={() => router.push("/Invoice/duplicateCredit")}
        >
          <Ionicons name="flash" size={18} color="#fff" />
          <Text style={styles.addNewText}>Add Sale Now</Text>
          <TouchableOpacity
            style={[
              styles.micButton,
              isProcessing && styles.micButtonActive,
              isRecording && styles.micButtonRecording
            ]}
            onPress={() => {
              if (inventoryCount === 0) {
                Toast.show({
                  type: "error",
                  text1: "Inventory Empty",
                  text2: "Please add items to inventory first",
                  position: "bottom",
                  visibilityTime: 3000,
                });
                return;
              }
              handleMicPress();
            }}
            onLongPress={async () => {
              if (isListening) {
                await sendAudioToServer();
              }
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialIcon
              name={isProcessing ? (isRecording ? "microphone" : "stop-circle") : "microphone"}
              size={20}
              color={isProcessing ? "#c6040a" : "#0079C0"}
            />
          </TouchableOpacity>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={styles.addNewButton}
          onPress={() => router.push("/Party Details/Parties/PartyFrom" as any)}
        >
          <Ionicons name="person-add" size={24} color="#fff" />
          <Text style={styles.addNewText}>Add New Party</Text>
        </TouchableOpacity>
      )}



      {/* Footer */}
      <Footer />



      {/* Transaction Modal */}
      <AddTransactionModal
        visible={showTransactionModal}
        onClose={() => setShowTransactionModal(false)}
      />

      {/* Party Details Show All Modal */}
      <PartyDetailsShowAllModal
        visible={showPartyDetailsShowAllModal}
        onClose={() => setShowPartyDetailsShowAllModal(false)}
      />

      {/* More Options Modal */}
      {/* <ShowAll_bank
        visible={showMoreOptionsModal}
        onClose={() => setShowMoreOptionsModal(false)}
      /> */}

      {/* Voice Assistant Modal */}
      <BillingVoiceAssistantModal
        visible={isProcessing}
        isRecording={isRecording}
        isListening={isListening}
        currentQuestion={currentQuestion}
        lastRecognized={lastRecognized}
        collectedBillingData={collectedBillingData}
        onClose={handleMicPress}
      />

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
                        if (await Sharing.isAvailableAsync()) {
                          await Sharing.shareAsync(file.uri, { dialogTitle: 'Share Invoice PDF' });
                        } else {
                          showAlert({
                            type: 'error',
                            title: 'Error',
                            message: 'Sharing is not available on this device',
                          });
                        }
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
    </SafeAreaView>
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
  tabContainer: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 4,
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  activeTab: {
    backgroundColor: "#c6040a",
    shadowColor: "#c6040a",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  activeTabText: {
    color: "#fff",
    fontWeight: "700",
  },
  lockedTab: {
    opacity: 0.6,
  },
  lockedTabContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  lockedTabText: {
    color: "#999",
  },
  lockIcon: {
    marginLeft: 0,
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
    bottom: 120,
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
    marginRight: 8,
    letterSpacing: 0.5,
  },
  micButton: {
    backgroundColor: '#E0F3FF',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    borderWidth: 2,
    borderColor: '#B6E0FA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 6,
  },
  micButtonActive: {
    backgroundColor: '#FFE5E5',
    borderColor: '#c6040a',
  },
  micButtonRecording: {
    backgroundColor: '#FFE5E5',
    borderColor: '#c6040a',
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
});

export default HomePage;
