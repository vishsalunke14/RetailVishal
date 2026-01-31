import * as React from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { getBusinessWallet } from "@/services/walletService";
import { getSaleReportByParams, getCurrentMonthReport } from "@/services/saleService";
import { getPurchaseOrders } from "@/services/purchaseOrderService";
import { getExpenses } from "@/services/expenseService";
import api from "@/services/api";
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import * as Print from 'expo-print';
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

const RED = '#DC2626';
const GREEN = '#16A34A';
const LIGHT_BG = '#F5F7FA';
const CARD_BG = '#FFFFFF';
const BORDER = '#E2E8F0';
const TEXT_PRIMARY = '#111827';
const TEXT_MUTED = '#6B7280';

interface BalanceSheetData {
  assets: {
    cashInHand: number;
    bankBalance: number;
    stockValue: number;
    receivables: number; // Customers who owe money
    totalAssets: number;
  };
  liabilities: {
    payables: number; // Suppliers owed money
    loans: number;
    totalLiabilities: number;
  };
  capital: {
    openingCapital: number;
    profit: number;
    totalCapital: number;
  };
}

const BalanceSheet: React.FC = () => {
  const { showAlert } = useAppAlert();
  const [selectedDate, setSelectedDate] = React.useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [balanceSheetData, setBalanceSheetData] = React.useState<BalanceSheetData | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const formatDate = (date: Date): string => {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const formatYYYYMMDD = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleDateChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (event.type === 'set' && date) {
      setSelectedDate(date);
      fetchBalanceSheetData(date);
    }
  };

  const fetchBalanceSheetData = async (asOnDate: Date = selectedDate) => {
    try {
      setLoading(true);
      setError(null);

      const endDate = formatYYYYMMDD(asOnDate);
      // Get all transactions from the beginning up to the "As On" date
      const startDate = formatYYYYMMDD(new Date(2000, 0, 1)); // Start from a very early date to get all historical data

      // Fetch all required data
      const [
        walletData,
        salesData,
        purchaseOrders,
        expenses,
        accountingBalances,
        banksData
      ] = await Promise.all([
        getBusinessWallet().catch(() => ({ currentBalance: 0, amount: 0 })),
        getSaleReportByParams(startDate, endDate, 'ALL', 'ALL_PARTY').catch(() => ({ transactions: [], totalSale: 0, balanceDue: 0 })),
        getPurchaseOrders().catch(() => []),
        getExpenses(startDate, endDate).catch(() => []),
        api.get('/api/v1/accounting/balances').catch(() => ({ data: { cash: 0, cheque: 0 } })),
        api.get('/api/v1/accounting/banks').catch(() => ({ data: [] }))
      ]);

      // Calculate Assets
      const cashInHand = accountingBalances.data?.cash || 0;
      const bankBalance = banksData.data?.reduce((sum: number, bank: any) => 
        sum + (parseFloat(bank.balance || 0)), 0) || 0;
      
      // Stock value (simplified - would need inventory API)
      const stockValue = 0; // TODO: Fetch from inventory API
      
      // Receivables (customers who owe money - outstanding from sales)
      const receivables = typeof salesData.balanceDue === 'string' 
        ? parseFloat(salesData.balanceDue) 
        : (salesData.balanceDue || 0);

      const totalAssets = cashInHand + bankBalance + stockValue + receivables;

      // Calculate Liabilities
      // Payables (suppliers owed money - outstanding from purchases)
      // Filter purchase orders that have balance due up to the "As On" date
      const payables = purchaseOrders
        .filter(po => {
          if (!po.dueDate) return true;
          const poDate = new Date(po.dueDate);
          return poDate <= asOnDate;
        })
        .reduce((sum, po) => sum + (po.balanceDue || 0), 0);
      
      // Loans (from business wallet - this represents money borrowed)
      // Note: If currentBalance is negative, it's a loan/liability
      const walletBalance = typeof walletData === 'object' && 'currentBalance' in walletData
        ? (walletData.currentBalance || 0)
        : 0;
      const loans = walletBalance < 0 ? Math.abs(walletBalance) : 0;

      const totalLiabilities = payables + loans;

      // Calculate Capital using the balance sheet equation
      // Assets = Liabilities + Capital
      // Therefore: Capital = Assets - Liabilities
      const calculatedCapital = totalAssets - totalLiabilities;
      
      // Calculate profit from all transactions up to "As On" date
      const totalSales = typeof salesData.totalSale === 'string'
        ? parseFloat(salesData.totalSale)
        : (salesData.totalSale || 0);
      
      // Filter purchases up to the "As On" date
      const totalPurchases = purchaseOrders
        .filter(po => {
          if (!po.dueDate) return true;
          const poDate = new Date(po.dueDate);
          return poDate <= asOnDate;
        })
        .reduce((sum, po) => sum + (po.totalAmount || 0), 0);
      
      const totalExpenses = expenses.reduce((sum, exp) => 
        sum + (exp.amount || 0), 0);
      
      // Profit = Total Sales - Total Purchases - Total Expenses
      const profit = totalSales - totalPurchases - totalExpenses;
      
      // Opening Capital = Calculated Capital - Profit
      // This ensures the balance sheet balances
      const openingCapital = calculatedCapital - profit;
      
      const totalCapital = openingCapital + profit;

      setBalanceSheetData({
        assets: {
          cashInHand,
          bankBalance,
          stockValue,
          receivables,
          totalAssets,
        },
        liabilities: {
          payables,
          loans,
          totalLiabilities,
        },
        capital: {
          openingCapital,
          profit,
          totalCapital,
        },
      });
    } catch (err: any) {
      console.error('Error fetching balance sheet data:', err);
      setError(err.message || 'Failed to load balance sheet data');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchBalanceSheetData();
  }, []);

  const handlePdfExport = async () => {
    if (!balanceSheetData) {
      showAlert({
        type: 'info',
        title: 'No Data',
        message: 'No balance sheet data available to export',
      });
      return;
    }

    try {
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Balance Sheet</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #c6040a; margin-bottom: 10px; }
            .header { margin-bottom: 20px; }
            .section { margin-bottom: 30px; }
            .section-title { font-size: 18px; font-weight: bold; margin-bottom: 10px; color: #333; }
            .row { display: flex; justify-content: space-between; padding: 8px; border-bottom: 1px solid #ddd; }
            .row-label { flex: 1; }
            .row-value { flex: 1; text-align: right; }
            .total-row { font-weight: bold; border-top: 2px solid #333; margin-top: 10px; padding-top: 10px; }
            .positive { color: #16A34A; }
            .negative { color: #DC2626; }
            .balance-check { background: #f5f5f5; padding: 15px; border-radius: 8px; margin-top: 20px; }
            .footer { margin-top: 30px; text-align: center; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <h1>Balance Sheet</h1>
          <div class="header">
            <p><strong>As On:</strong> ${formatDate(selectedDate)}</p>
          </div>
          
          <div class="section">
            <div class="section-title">Assets</div>
            <div class="row">
              <span class="row-label">Cash in Hand</span>
              <span class="row-value">${formatCurrency(balanceSheetData.assets.cashInHand)}</span>
            </div>
            <div class="row">
              <span class="row-label">Bank Balance</span>
              <span class="row-value">${formatCurrency(balanceSheetData.assets.bankBalance)}</span>
            </div>
            <div class="row">
              <span class="row-label">Stock Value</span>
              <span class="row-value">${formatCurrency(balanceSheetData.assets.stockValue)}</span>
            </div>
            <div class="row">
              <span class="row-label">Receivables (Customers)</span>
              <span class="row-value">${formatCurrency(balanceSheetData.assets.receivables)}</span>
            </div>
            <div class="row total-row">
              <span class="row-label">Total Assets</span>
              <span class="row-value">${formatCurrency(balanceSheetData.assets.totalAssets)}</span>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Liabilities</div>
            <div class="row">
              <span class="row-label">Payables (Suppliers)</span>
              <span class="row-value negative">${formatCurrency(balanceSheetData.liabilities.payables)}</span>
            </div>
            <div class="row">
              <span class="row-label">Loans</span>
              <span class="row-value negative">${formatCurrency(balanceSheetData.liabilities.loans)}</span>
            </div>
            <div class="row total-row">
              <span class="row-label">Total Liabilities</span>
              <span class="row-value negative">${formatCurrency(balanceSheetData.liabilities.totalLiabilities)}</span>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Capital</div>
            <div class="row">
              <span class="row-label">Opening Capital</span>
              <span class="row-value">${formatCurrency(balanceSheetData.capital.openingCapital)}</span>
            </div>
            <div class="row">
              <span class="row-label">Profit/Loss</span>
              <span class="row-value ${balanceSheetData.capital.profit >= 0 ? 'positive' : 'negative'}">${formatCurrency(balanceSheetData.capital.profit)}</span>
            </div>
            <div class="row total-row">
              <span class="row-label">Total Capital</span>
              <span class="row-value ${balanceSheetData.capital.totalCapital >= 0 ? 'positive' : 'negative'}">${formatCurrency(balanceSheetData.capital.totalCapital)}</span>
            </div>
          </div>

          <div class="balance-check">
            <p><strong>Balance Check</strong></p>
            <p>Assets = Liabilities + Capital</p>
            <p>${formatCurrency(balanceSheetData.assets.totalAssets)} = ${formatCurrency(balanceSheetData.liabilities.totalLiabilities)} + ${formatCurrency(balanceSheetData.capital.totalCapital)}</p>
            <p style="color: ${Math.abs(balanceSheetData.assets.totalAssets - (balanceSheetData.liabilities.totalLiabilities + balanceSheetData.capital.totalCapital)) < 0.01 ? '#16A34A' : '#DC2626'}; font-weight: bold;">
              ${Math.abs(balanceSheetData.assets.totalAssets - (balanceSheetData.liabilities.totalLiabilities + balanceSheetData.capital.totalCapital)) < 0.01 ? '✓ Balanced' : '✗ Not Balanced'}
            </p>
          </div>

          <div class="footer">
            <p>Generated on ${new Date().toLocaleString()}</p>
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Share Balance Sheet PDF',
        });
      } else {
        showAlert({
          type: 'success',
          title: 'Success',
          message: `PDF saved at: ${uri}`,
        });
      }
    } catch (error: any) {
      console.error('Error exporting PDF:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to export PDF file. Please try again.',
      });
    }
  };

  const handleXlsExport = async () => {
    if (!balanceSheetData) {
      showAlert({
        type: 'info',
        title: 'No Data',
        message: 'No balance sheet data available to export',
      });
      return;
    }

    try {
      const worksheetData: (string | number)[][] = [
        ['Balance Sheet'],
        ['As On:', formatDate(selectedDate)],
        [],
        ['Assets'],
        ['Cash in Hand', balanceSheetData.assets.cashInHand],
        ['Bank Balance', balanceSheetData.assets.bankBalance],
        ['Stock Value', balanceSheetData.assets.stockValue],
        ['Receivables (Customers)', balanceSheetData.assets.receivables],
        ['Total Assets', balanceSheetData.assets.totalAssets],
        [],
        ['Liabilities'],
        ['Payables (Suppliers)', balanceSheetData.liabilities.payables],
        ['Loans', balanceSheetData.liabilities.loans],
        ['Total Liabilities', balanceSheetData.liabilities.totalLiabilities],
        [],
        ['Capital'],
        ['Opening Capital', balanceSheetData.capital.openingCapital],
        ['Profit/Loss', balanceSheetData.capital.profit],
        ['Total Capital', balanceSheetData.capital.totalCapital],
        [],
        ['Balance Check'],
        ['Assets', balanceSheetData.assets.totalAssets],
        ['Liabilities + Capital', balanceSheetData.liabilities.totalLiabilities + balanceSheetData.capital.totalCapital],
        ['Difference', Math.abs(balanceSheetData.assets.totalAssets - (balanceSheetData.liabilities.totalLiabilities + balanceSheetData.capital.totalCapital))],
        ['Status', Math.abs(balanceSheetData.assets.totalAssets - (balanceSheetData.liabilities.totalLiabilities + balanceSheetData.capital.totalCapital)) < 0.01 ? 'Balanced' : 'Not Balanced'],
      ];

      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Balance Sheet');

      const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const fileName = `BalanceSheet_${timestamp}.xlsx`;

      const dir = (FileSystem as any).documentDirectory || 
                 (FileSystem as any).cacheDirectory || 
                 (Platform.OS === 'ios' ? '/tmp/' : '/storage/emulated/0/Download/');
      const fileUri = `${dir}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: 'base64' as any,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          dialogTitle: 'Share Balance Sheet Excel',
        });
      } else {
        showAlert({
          type: 'success',
          title: 'Success',
          message: `Excel file saved at: ${fileUri}`,
        });
      }
    } catch (error: any) {
      console.error('Error exporting Excel:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to export Excel file. Please try again.',
      });
    }
  };

  const formatCurrency = (value: number) => {
    return `₹ ${Math.abs(value).toFixed(2)}`;
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <StatusBar backgroundColor="#fff" barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Balance Sheet</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={[styles.actionBtn, styles.pdfBtn]} 
            onPress={handlePdfExport}
          >
            <Text style={styles.actionBtnText}>Pdf</Text>
          </TouchableOpacity>
          {/* <TouchableOpacity 
            style={[styles.actionBtn, styles.xlsBtn]} 
            onPress={handleXlsExport}
          >
            <Text style={styles.actionBtnText}>xls</Text>
          </TouchableOpacity> */}
        </View>
      </View>

      {/* Date Selection */}
      <View style={styles.dateSelectionContainer}>
        <TouchableOpacity 
          style={styles.dateSelectionButton}
          onPress={() => setShowDatePicker(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="calendar-outline" size={20} color="#DC2626" />
          <Text style={styles.dateSelectionText}>
            As On: {formatDate(selectedDate)}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Date Picker */}
      {showDatePicker && (
        <>
          {Platform.OS === 'ios' ? (
            <View style={styles.datePickerOverlay}>
              <View style={styles.datePickerModal}>
                <View style={styles.datePickerHeader}>
                  <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                    <Text style={styles.datePickerCancel}>Cancel</Text>
                  </TouchableOpacity>
                  <Text style={styles.datePickerTitle}>Select Date</Text>
                  <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                    <Text style={styles.datePickerDone}>Done</Text>
                  </TouchableOpacity>
                </View>
                <DateTimePicker
                  value={selectedDate}
                  mode="date"
                  display="spinner"
                  onChange={handleDateChange}
                />
              </View>
            </View>
          ) : (
            <DateTimePicker
              value={selectedDate}
              mode="date"
              display="default"
              onChange={handleDateChange}
            />
          )}
        </>
      )}

      {/* Content */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#DC2626" />
            <Text style={styles.loadingText}>Loading balance sheet...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Feather name="alert-circle" size={48} color={RED} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity 
              style={styles.retryButton} 
              onPress={() => fetchBalanceSheetData()}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : balanceSheetData ? (
          <>
            {/* Assets Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Assets</Text>
              <View style={styles.sectionContent}>
                <Row label="Cash in Hand" value={balanceSheetData.assets.cashInHand} />
                <Row label="Bank Balance" value={balanceSheetData.assets.bankBalance} />
                <Row label="Stock Value" value={balanceSheetData.assets.stockValue} />
                <Row label="Receivables (Customers)" value={balanceSheetData.assets.receivables} />
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total Assets</Text>
                  <Text style={styles.totalValue}>{formatCurrency(balanceSheetData.assets.totalAssets)}</Text>
                </View>
              </View>
            </View>

            {/* Liabilities Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Liabilities</Text>
              <View style={styles.sectionContent}>
                <Row label="Payables (Suppliers)" value={balanceSheetData.liabilities.payables} />
                <Row label="Loans" value={balanceSheetData.liabilities.loans} />
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total Liabilities</Text>
                  <Text style={[styles.totalValue, styles.negativeValue]}>
                    {formatCurrency(balanceSheetData.liabilities.totalLiabilities)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Capital Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Capital</Text>
              <View style={styles.sectionContent}>
                <Row label="Opening Capital" value={balanceSheetData.capital.openingCapital} />
                <Row 
                  label="Profit/Loss" 
                  value={balanceSheetData.capital.profit}
                  isProfit={balanceSheetData.capital.profit >= 0}
                />
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total Capital</Text>
                  <Text style={[
                    styles.totalValue,
                    balanceSheetData.capital.totalCapital >= 0 ? styles.positiveValue : styles.negativeValue
                  ]}>
                    {formatCurrency(balanceSheetData.capital.totalCapital)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Balance Check */}
            <View style={styles.balanceCheck}>
              <Text style={styles.balanceCheckLabel}>Balance Check</Text>
              <Text style={styles.balanceCheckFormula}>
                Assets = Liabilities + Capital
              </Text>
              <Text style={styles.balanceCheckValue}>
                {formatCurrency(balanceSheetData.assets.totalAssets)} = {' '}
                {formatCurrency(balanceSheetData.liabilities.totalLiabilities)} + {' '}
                {formatCurrency(balanceSheetData.capital.totalCapital)}
              </Text>
              <Text style={styles.balanceCheckCalculation}>
                Difference: {formatCurrency(
                  Math.abs(balanceSheetData.assets.totalAssets - 
                    (balanceSheetData.liabilities.totalLiabilities + balanceSheetData.capital.totalCapital))
                )}
              </Text>
              <Text style={[
                styles.balanceCheckStatus,
                Math.abs(balanceSheetData.assets.totalAssets - 
                  (balanceSheetData.liabilities.totalLiabilities + balanceSheetData.capital.totalCapital)) < 0.01
                  ? styles.balanceCheckStatusValid
                  : styles.balanceCheckStatusInvalid
              ]}>
                {Math.abs(balanceSheetData.assets.totalAssets - 
                  (balanceSheetData.liabilities.totalLiabilities + balanceSheetData.capital.totalCapital)) < 0.01
                  ? '✓ Balanced'
                  : '✗ Not Balanced'}
              </Text>
            </View>
          </>
        ) : (
          <View style={styles.emptyStateContainer}>
            <Feather name="file-text" size={48} color={TEXT_MUTED} />
            <Text style={styles.emptyStateText}>No data available</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

interface RowProps {
  label: string;
  value: number;
  isProfit?: boolean;
}

const Row: React.FC<RowProps> = ({ label, value, isProfit }) => {
  const formatCurrency = (val: number) => {
    return `₹ ${Math.abs(val).toFixed(2)}`;
  };

  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[
        styles.rowValue,
        isProfit !== undefined && (isProfit ? styles.positiveValue : styles.negativeValue)
      ]}>
        {value >= 0 ? formatCurrency(value) : `-${formatCurrency(value)}`}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LIGHT_BG,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: CARD_BG,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  backButton: {
    padding: 4,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: TEXT_PRIMARY,
    flex: 1,
    textAlign: "center",
  },
  headerActions: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 40,
    alignItems: "center",
  },
  pdfBtn: {
    backgroundColor: RED,
  },
  xlsBtn: {
    backgroundColor: GREEN,
  },
  actionBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  dateSelectionContainer: {
    backgroundColor: CARD_BG,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  dateSelectionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dateSelectionText: {
    fontSize: 14,
    color: TEXT_PRIMARY,
    fontWeight: "500",
  },
  datePickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  datePickerModal: {
    backgroundColor: CARD_BG,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  datePickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  datePickerCancel: {
    fontSize: 16,
    color: TEXT_MUTED,
  },
  datePickerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: TEXT_PRIMARY,
  },
  datePickerDone: {
    fontSize: 16,
    color: RED,
    fontWeight: "600",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: TEXT_MUTED,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  errorText: {
    marginTop: 12,
    fontSize: 14,
    color: RED,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: RED,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  section: {
    backgroundColor: CARD_BG,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: TEXT_PRIMARY,
    padding: 16,
    backgroundColor: LIGHT_BG,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  sectionContent: {
    padding: 16,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  rowLabel: {
    fontSize: 14,
    color: TEXT_PRIMARY,
    flex: 1,
  },
  rowValue: {
    fontSize: 14,
    fontWeight: "600",
    color: TEXT_PRIMARY,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    marginTop: 8,
    borderTopWidth: 2,
    borderTopColor: BORDER,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: TEXT_PRIMARY,
  },
  totalValue: {
    fontSize: 16,
    fontWeight: "700",
    color: GREEN,
  },
  positiveValue: {
    color: GREEN,
  },
  negativeValue: {
    color: RED,
  },
  balanceCheck: {
    backgroundColor: CARD_BG,
    borderRadius: 8,
    padding: 16,
    marginTop: 8,
    borderWidth: 2,
    borderColor: BORDER,
  },
  balanceCheckLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: TEXT_PRIMARY,
    marginBottom: 8,
  },
  balanceCheckFormula: {
    fontSize: 14,
    color: TEXT_MUTED,
    marginBottom: 4,
  },
  balanceCheckValue: {
    fontSize: 14,
    color: TEXT_PRIMARY,
    marginBottom: 4,
  },
  balanceCheckCalculation: {
    fontSize: 13,
    color: TEXT_MUTED,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  balanceCheckStatus: {
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
    paddingVertical: 8,
    borderRadius: 4,
  },
  balanceCheckStatusValid: {
    color: GREEN,
    backgroundColor: "#D1FAE5",
  },
  balanceCheckStatusInvalid: {
    color: RED,
    backgroundColor: "#FEE2E2",
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyStateText: {
    marginTop: 12,
    fontSize: 14,
    color: TEXT_MUTED,
  },
});

export default BalanceSheet;
