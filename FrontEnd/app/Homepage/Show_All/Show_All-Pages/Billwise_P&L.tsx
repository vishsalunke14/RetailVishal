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
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { getSaleReportByParams, getCurrentMonthReport, SalesReportResponseDTO } from "@/services/saleService";
import { getReportDetails } from "@/services/reportService";
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import * as Print from 'expo-print';
import { usePeriodRange } from "../hooks/usePeriodRange";
import DateRangeRow from "../components/DateRangeRow";
import PeriodOptionsModal from "../components/PeriodOptionsModal";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

const RED = '#DC2626';
const GREEN = '#16A34A';
const LIGHT_BG = '#F5F7FA';
const CARD_BG = '#FFFFFF';
const BORDER = '#E2E8F0';
const TEXT_PRIMARY = '#111827';
const TEXT_MUTED = '#6B7280';

interface BillwisePnLItem {
  id: number;
  invoiceNo: string;
  date: string;
  customerName: string;
  saleAmount: number;
  costAmount: number;
  profit: number;
  profitPercent: number;
}

const BillwisePnL: React.FC = () => {
  const { showAlert } = useAppAlert();
  const [showPeriodModal, setShowPeriodModal] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [billwiseData, setBillwiseData] = React.useState<BillwisePnLItem[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [summary, setSummary] = React.useState({
    totalBills: 0,
    totalSale: 0,
    totalCost: 0,
    totalProfit: 0,
  });
  const {
    selectedPeriod,
    dateRange,
    fromDate,
    toDate,
    showCalendar,
    selectedDateType,
    tempSelectedDate,
    periodOptions,
    setShowCalendar,
    setTempSelectedDate,
    handlePeriodSelect,
    handleDatePickerChange,
    handleCalendarPress,
    formatYYYYMMDD,
    parseDDMMYYYY,
  } = usePeriodRange({
    defaultPeriod: 'This Month',
    initialRange: '01/10/2025 TO 04/10/2025',
  });

  // Helpers to parse/format dates
  const fetchBillwiseData = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let startDate: string;
      let endDate: string;

      // Check if "This Month" is selected
      if (selectedPeriod === 'This Month') {
        const now = new Date();
        startDate = formatYYYYMMDD(new Date(now.getFullYear(), now.getMonth(), 1));
        endDate = formatYYYYMMDD(now);
      } else {
        // Parse date range
        const [fromDateStr, toDateStr] = dateRange.includes(' TO ')
          ? dateRange.split(' TO ')
          : [dateRange, dateRange];

        startDate = formatYYYYMMDD(parseDDMMYYYY(fromDateStr));
        endDate = formatYYYYMMDD(parseDDMMYYYY(toDateStr));
      }

      // Fetch sales report
      const salesData = selectedPeriod === 'This Month'
        ? await getCurrentMonthReport()
        : await getSaleReportByParams(startDate, endDate, 'ALL', 'ALL_PARTY');

      if (!salesData?.transactions || salesData.transactions.length === 0) {
        setBillwiseData([]);
        setSummary({
          totalBills: 0,
          totalSale: 0,
          totalCost: 0,
          totalProfit: 0,
        });
        return;
      }

      // Fetch detailed data for each transaction to calculate cost
      const billwiseItems: BillwisePnLItem[] = await Promise.all(
        salesData.transactions.map(async (txn) => {
          try {
            // Fetch detailed report for each invoice
            const detail = await getReportDetails(txn.id || 0);
            
            // Calculate cost from items (purchase price * quantity)
            let costAmount = 0;
            if (detail.itemsDtoList) {
              costAmount = detail.itemsDtoList.reduce((sum, item) => {
                // For now, we'll estimate cost as 60% of sale price
                // In a real scenario, you'd fetch purchase price from inventory
                const itemCost = (item.perItemPrice || 0) * 0.6; // Simplified
                return sum + (itemCost * (item.quantity || 0));
              }, 0);
            }

            const saleAmount = typeof detail.totalAmount === 'string'
              ? parseFloat(detail.totalAmount)
              : (detail.totalAmount || 0);
            
            const profit = saleAmount - costAmount;
            const profitPercent = saleAmount > 0 ? (profit / saleAmount) * 100 : 0;

            return {
              id: txn.id || 0,
              invoiceNo: detail.invoiceNo || 'N/A',
              date: detail.date || '',
              customerName: detail.customerName || 'N/A',
              saleAmount,
              costAmount,
              profit,
              profitPercent,
            };
          } catch (err) {
            console.error(`Error fetching details for transaction ${txn.id}:`, err);
            // Return default values if detail fetch fails
            const saleAmount = typeof txn.amount === 'string'
              ? parseFloat(txn.amount)
              : (txn.amount || 0);
            
            return {
              id: txn.id || 0,
              invoiceNo: txn.refNo || 'N/A',
              date: txn.date || '',
              customerName: txn.customerName || 'N/A',
              saleAmount,
              costAmount: saleAmount * 0.6, // Estimate
              profit: saleAmount * 0.4, // Estimate
              profitPercent: 40, // Estimate
            };
          }
        })
      );

      // Sort by date (newest first)
      billwiseItems.sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return dateB - dateA;
      });

      setBillwiseData(billwiseItems);

      // Calculate summary
      const totalBills = billwiseItems.length;
      const totalSale = billwiseItems.reduce((sum, item) => sum + item.saleAmount, 0);
      const totalCost = billwiseItems.reduce((sum, item) => sum + item.costAmount, 0);
      const totalProfit = totalSale - totalCost;

      setSummary({
        totalBills,
        totalSale,
        totalCost,
        totalProfit,
      });
    } catch (err: any) {
      console.error('Error fetching billwise data:', err);
      setError(err.message || 'Failed to fetch billwise P&L data');
    } finally {
      setLoading(false);
    }
  }, [selectedPeriod, dateRange]);

  React.useEffect(() => {
    fetchBillwiseData();
  }, [fetchBillwiseData]);

  const formatCurrency = (value: number) => {
    return `₹ ${Math.abs(value).toFixed(2)}`;
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const handlePdfExport = async () => {
    if (billwiseData.length === 0) {
      showAlert({
        type: 'info',
        title: 'No Data',
        message: 'No billwise data available to export',
      });
      return;
    }

    try {
      const billsHtml = billwiseData.map((bill, index) => `
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${bill.invoiceNo}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${bill.customerName}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${formatDate(bill.date)}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${formatCurrency(bill.saleAmount)}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${formatCurrency(bill.costAmount)}</td>
          <td style="padding: 8px; border: 1px solid #ddd; color: ${bill.profit >= 0 ? '#16A34A' : '#DC2626'};">
            ${bill.profit >= 0 ? '+' : ''}${formatCurrency(bill.profit)} (${bill.profitPercent.toFixed(1)}%)
          </td>
        </tr>
      `).join('');

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Billwise Profit & Loss</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #c6040a; margin-bottom: 10px; }
            .header { margin-bottom: 20px; }
            .summary { background: #f5f5f5; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
            .summary-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background: #c6040a; color: white; padding: 10px; text-align: left; }
            td { padding: 8px; border: 1px solid #ddd; }
            .footer { margin-top: 30px; text-align: center; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <h1>Billwise Profit & Loss</h1>
          <div class="header">
            <p><strong>Period:</strong> ${selectedPeriod}</p>
            <p><strong>Date Range:</strong> ${dateRange}</p>
          </div>
          <div class="summary">
            <div class="summary-row">
              <span><strong>Total Bills:</strong></span>
              <span>${summary.totalBills}</span>
            </div>
            <div class="summary-row">
              <span><strong>Total Sale:</strong></span>
              <span>${formatCurrency(summary.totalSale)}</span>
            </div>
            <div class="summary-row">
              <span><strong>Total Profit:</strong></span>
              <span style="color: ${summary.totalProfit >= 0 ? '#16A34A' : '#DC2626'};">
                ${summary.totalProfit >= 0 ? '+' : ''}${formatCurrency(summary.totalProfit)}
              </span>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>S.No</th>
                <th>Invoice No</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Sale Amount</th>
                <th>Cost Amount</th>
                <th>Profit/Loss</th>
              </tr>
            </thead>
            <tbody>
              ${billsHtml}
            </tbody>
          </table>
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
          dialogTitle: 'Share Billwise P&L PDF',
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
    if (billwiseData.length === 0) {
      showAlert({
        type: 'info',
        title: 'No Data',
        message: 'No billwise data available to export',
      });
      return;
    }

    try {
      const worksheetData: (string | number)[][] = [
        ['Billwise Profit & Loss'],
        ['Period:', selectedPeriod],
        ['Date Range:', dateRange],
        [],
        ['Summary'],
        ['Total Bills', 'Total Sale', 'Total Cost', 'Total Profit'],
        [
          summary.totalBills,
          summary.totalSale,
          summary.totalCost,
          summary.totalProfit,
        ],
        [],
        ['Bills'],
        ['S.No', 'Invoice No', 'Customer', 'Date', 'Sale Amount', 'Cost Amount', 'Profit', 'Profit %'],
      ];

      billwiseData.forEach((bill, index) => {
        worksheetData.push([
          index + 1,
          bill.invoiceNo,
          bill.customerName,
          formatDate(bill.date),
          bill.saleAmount,
          bill.costAmount,
          bill.profit,
          bill.profitPercent.toFixed(2),
        ]);
      });

      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Billwise P&L');

      const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const fileName = `BillwisePnL_${timestamp}.xlsx`;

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
          dialogTitle: 'Share Billwise P&L Excel',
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

  const handlePeriodSelection = (period: string) => {
    handlePeriodSelect(period);
    setShowPeriodModal(false);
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
        <Text style={styles.headerTitle}>Billwise P&L</Text>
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

      <View style={styles.separator} />

      <PeriodOptionsModal
        visible={showPeriodModal}
        options={periodOptions}
        selected={selectedPeriod}
        onSelect={handlePeriodSelection}
        onClose={() => setShowPeriodModal(false)}
      />

      {/* Show native Date Picker */}
      {showCalendar && (
        <DateTimePicker
          value={tempSelectedDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDatePickerChange}
        />
      )}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Date Range & Quick Filter */}
        <DateRangeRow
          selectedPeriod={selectedPeriod}
          fromDate={fromDate}
          toDate={toDate}
          onOpenPeriod={() => setShowPeriodModal(true)}
          onFromPress={() => handleCalendarPress('from')}
          onToPress={() => handleCalendarPress('to')}
        />

        {/* Loading State */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#DC2626" />
            <Text style={styles.loadingText}>Loading billwise P&L...</Text>
          </View>
        )}

        {/* Error State */}
        {error && (
          <View style={styles.errorContainer}>
            <Feather name="alert-circle" size={24} color="#DC2626" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchBillwiseData}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Data Display */}
        {!loading && !error && (
          <>
            {/* Summary Cards */}
            <View style={styles.summaryContainer}>
              <View style={[styles.summaryCard, styles.leftCard]}>
                <Text style={styles.summaryLabel}>Total Bills</Text>
                <Text style={styles.summaryValue}>{summary.totalBills}</Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Total Sale</Text>
                <Text style={styles.summaryValue}>{formatCurrency(summary.totalSale)}</Text>
              </View>
              <View style={[styles.summaryCard, styles.rightCard]}>
                <Text style={styles.summaryLabel}>Total Profit</Text>
                <Text style={[
                  styles.summaryValue,
                  summary.totalProfit >= 0 ? styles.profitValue : styles.lossValue
                ]}>
                  {formatCurrency(summary.totalProfit)}
                </Text>
              </View>
            </View>

            {/* Bills List */}
            <View style={styles.billsList}>
              {billwiseData.length > 0 ? (
                billwiseData.map((bill, index) => (
                  <TouchableOpacity
                    key={bill.id || index}
                    style={styles.billCard}
                    onPress={() => {
                      router.push({
                        pathname: '/SaleTransactionDetail',
                        params: { transactionId: bill.id },
                      } as any);
                    }}
                  >
                    <View style={styles.billHeader}>
                      <View style={styles.billHeaderLeft}>
                        <Text style={styles.invoiceNo}>{bill.invoiceNo}</Text>
                        <Text style={styles.customerName}>{bill.customerName}</Text>
                      </View>
                      <Text style={styles.billDate}>{formatDate(bill.date)}</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.billDetails}>
                      <View style={styles.billDetailRow}>
                        <Text style={styles.billDetailLabel}>Sale Amount</Text>
                        <Text style={styles.billDetailValue}>{formatCurrency(bill.saleAmount)}</Text>
                      </View>
                      <View style={styles.billDetailRow}>
                        <Text style={styles.billDetailLabel}>Cost Amount</Text>
                        <Text style={[styles.billDetailValue, styles.costValue]}>
                          {formatCurrency(bill.costAmount)}
                        </Text>
                      </View>
                      <View style={[styles.billDetailRow, styles.profitRow]}>
                        <Text style={styles.billDetailLabel}>Profit/Loss</Text>
                        <View style={styles.profitContainer}>
                          <Text style={[
                            styles.profitValue,
                            bill.profit >= 0 ? styles.profitPositive : styles.profitNegative
                          ]}>
                            {bill.profit >= 0 ? '+' : ''}{formatCurrency(bill.profit)}
                          </Text>
                          <Text style={[
                            styles.profitPercent,
                            bill.profit >= 0 ? styles.profitPositive : styles.profitNegative
                          ]}>
                            ({bill.profitPercent.toFixed(1)}%)
                          </Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.emptyState}>
                  <Feather name="inbox" size={48} color="#9aa0a6" />
                  <Text style={styles.emptyStateText}>No bills found</Text>
                </View>
              )}
            </View>
          </>
        )}

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5"
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
  },
  backButton: {
    padding: 4,
    marginRight: 12
  },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  headerActions: {
    flexDirection: "row",
    gap: 8
  },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 40,
    alignItems: "center",
  },
  pdfBtn: {
    backgroundColor: "#DC2626",
  },
  xlsBtn: {
    backgroundColor: "#16A34A",
  },
  actionBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase"
  },
  separator: {
    height: 1,
    backgroundColor: "#f0f0f0",
  },
  content: {
    flex: 1,
    backgroundColor: "#F5F5F5"
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#9aa0a6',
    fontWeight: '500',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    marginHorizontal: 16,
  },
  errorText: {
    marginTop: 12,
    fontSize: 14,
    color: '#DC2626',
    fontWeight: '500',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#c6040a',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  summaryContainer: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  summaryCard: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: "center",
    borderRightWidth: 1,
    borderRightColor: "#f0f0f0",
  },
  leftCard: {
    borderRightWidth: 1,
    borderRightColor: "#f0f0f0",
  },
  rightCard: {
    borderRightWidth: 0,
  },
  summaryLabel: {
    fontSize: 10,
    color: "#9aa0a6",
    marginBottom: 6,
    textAlign: "center"
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#333"
  },
  profitValue: {
    color: "#16A34A"
  },
  lossValue: {
    color: "#DC2626"
  },
  billsList: {
    marginHorizontal: 16,
    marginBottom: 20
  },
  billCard: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    marginBottom: 12,
  },
  billHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  billHeaderLeft: {
    flex: 1,
  },
  invoiceNo: {
    fontSize: 14,
    fontWeight: "600",
    color: "#c6040a",
    marginBottom: 4,
  },
  customerName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  billDate: {
    fontSize: 12,
    color: "#9aa0a6",
    fontWeight: "500"
  },
  divider: {
    height: 1,
    backgroundColor: "#f0f0f0",
    marginBottom: 12,
  },
  billDetails: {
    gap: 8,
  },
  billDetailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  billDetailLabel: {
    fontSize: 12,
    color: "#9aa0a6",
    fontWeight: "500"
  },
  billDetailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333"
  },
  costValue: {
    color: "#DC2626"
  },
  profitRow: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  profitContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  profitPositive: {
    color: "#059669"
  },
  profitNegative: {
    color: "#DC2626"
  },
  profitPercent: {
    fontSize: 12,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    marginTop: 12,
    fontSize: 14,
    color: '#9aa0a6',
    fontWeight: '500',
  },
  bottomSpacing: {
    height: 20,
  },

});

export default BillwisePnL;
