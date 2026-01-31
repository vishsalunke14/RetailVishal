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
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import * as Print from 'expo-print';

import { DayBookService } from "@/services/dayBookService";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider"; 

interface DayBookTransaction {
  id: string | number;
  type: string;
  particular: string;
  amount: number;
  time?: string;
}

const DayBook: React.FC = () => {
  const { showAlert } = useAppAlert();
  const [selectedDate, setSelectedDate] = React.useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [transactions, setTransactions] = React.useState<DayBookTransaction[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  
  const [summary, setSummary] = React.useState({
    totalIncome: 0,
    totalExpense: 0,
    netBalance: 0,
  });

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

  const fetchDayBookData = async (date: Date = selectedDate) => {
    try {
      setLoading(true);
      setError(null);

      const dateStr = formatYYYYMMDD(date);
      
      const data = await DayBookService.getDayBookByDate(dateStr);

      // 1. Map API Items to UI Transactions
      const mappedTransactions: DayBookTransaction[] = data.dayBookItemsList.map((item, index) => {
        // Determine amount: MoneyIn is positive, MoneyOut is negative
        // The API returns moneyOut as a positive number (e.g. 50.00), 
        // but UI expects negative for expenses to handle coloring.
        let amount = 0;
        if (item.moneyIn !== null && item.moneyIn !== 0) {
            amount = item.moneyIn;
        } else if (item.moneyOut !== null && item.moneyOut !== 0) {
            amount = -item.moneyOut; 
        }

        return {
            id: index, 
            type: item.paymentType,
            particular: item.title,
            amount: amount,
            time: item.time || '',
        };
      });

      setTransactions(mappedTransactions);

      // 2. Map API Summary to UI State
      setSummary({
        totalIncome: data.moneyIn,
        totalExpense: data.moneyOut,
        netBalance: data.totalAmount, // Assuming totalAmount is (In - Out)
      });

    } catch (err: any) {
      console.error('Error fetching day book data:', err);
      setError(err.message || 'Failed to load day book data');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchDayBookData();
  }, []);

  const handleDateChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (event.type === 'set' && date) {
      setSelectedDate(date);
      fetchDayBookData(date);
    }
  };

  const handlePdfExport = async () => {
    if (transactions.length === 0) {
      showAlert({
        type: 'info',
        title: 'No Data',
        message: 'No transactions available to export',
      });
      return;
    }

    try {
      const transactionsHtml = transactions.map((txn, index) => `
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${txn.type}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${txn.particular}</td>
          <td style="padding: 8px; border: 1px solid #ddd; color: ${txn.amount > 0 ? '#16A34A' : '#DC2626'};">
            ${txn.amount > 0 ? '+' : ''}${formatCurrency(txn.amount)}
          </td>
        </tr>
      `).join('');

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Day Book</title>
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
          <h1>Day Book</h1>
          <div class="header">
            <p><strong>Date:</strong> ${formatDate(selectedDate)}</p>
          </div>
          <div class="summary">
            <div class="summary-row">
              <span><strong>Total Income:</strong></span>
              <span style="color: #16A34A;">${formatCurrency(summary.totalIncome)}</span>
            </div>
            <div class="summary-row">
              <span><strong>Total Expense:</strong></span>
              <span style="color: #DC2626;">${formatCurrency(summary.totalExpense)}</span>
            </div>
            <div class="summary-row">
              <span><strong>Net Balance:</strong></span>
              <span style="color: ${summary.netBalance >= 0 ? '#16A34A' : '#DC2626'};">
                ${formatCurrency(summary.netBalance)}
              </span>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>S.No</th>
                <th>Type</th>
                <th>Particular</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              ${transactionsHtml}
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
          dialogTitle: 'Share Day Book PDF',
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
    if (transactions.length === 0) {
        showAlert({
          type: 'info',
          title: 'No Data',
          message: 'No transactions available to export',
        });
        return;
      }
  
      try {
        const worksheetData: (string | number)[][] = [
          ['Day Book'],
          ['Date:', formatDate(selectedDate)],
          [],
          ['Summary'],
          ['Total Income', 'Total Expense', 'Net Balance'],
          [
            summary.totalIncome,
            summary.totalExpense,
            summary.netBalance,
          ],
          [],
          ['Transactions'],
          ['S.No', 'Type', 'Particular', 'Amount'],
        ];
  
        transactions.forEach((txn, index) => {
          worksheetData.push([
            index + 1,
            txn.type,
            txn.particular,
            txn.amount,
          ]);
        });
  
        const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Day Book');
  
        const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
        const fileName = `DayBook_${timestamp}.xlsx`;
  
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
            dialogTitle: 'Share Day Book Excel',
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
        <Text style={styles.headerTitle}>Day Book</Text>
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
            Select Date: {formatDate(selectedDate)}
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
            <Text style={styles.loadingText}>Loading day book...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Feather name="alert-circle" size={48} color="#DC2626" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity 
              style={styles.retryButton} 
              onPress={() => fetchDayBookData()}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : transactions.length === 0 ? (
          <View style={styles.emptyStateContainer}>
            <View style={styles.emptyStateIconContainer}>
              <View style={styles.documentIconBack}>
                <Ionicons name="document-text-outline" size={80} color="#BAE6FD" />
              </View>
              <View style={styles.documentIconFront}>
                <Ionicons name="document-text-outline" size={80} color="#7DD3FC" />
              </View>
            </View>
            <Text style={styles.emptyStateTitle}>No Data Available</Text>
            <Text style={styles.emptyStateText}>
              No transactions found for this date. Please try selecting a different date.
            </Text>
          </View>
        ) : (
          <>
            {/* Summary Cards */}
            <View style={styles.summaryContainer}>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Total Income</Text>
                <Text style={styles.summaryValueIncome}>{formatCurrency(summary.totalIncome)}</Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Total Expense</Text>
                <Text style={styles.summaryValueExpense}>{formatCurrency(summary.totalExpense)}</Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Net Balance</Text>
                <Text style={[
                  styles.summaryValue,
                  summary.netBalance >= 0 ? styles.netBalancePositive : styles.netBalanceNegative
                ]}>
                  {formatCurrency(summary.netBalance)}
                </Text>
              </View>
            </View>

            {/* Transactions List */}
            <View style={styles.transactionsList}>
              <Text style={styles.sectionTitle}>Transactions</Text>
              {transactions.map((txn, index) => (
                <View key={txn.id || index} style={styles.transactionRow}>
                  <View style={styles.transactionLeft}>
                    <View style={[
                      styles.typeIndicator,
                      txn.amount > 0 ? styles.typeIndicatorIncome : styles.typeIndicatorExpense
                    ]}>
                      <Ionicons 
                        name={txn.amount > 0 ? 'arrow-down' : 'arrow-up'} 
                        size={16} 
                        color="#fff" 
                      />
                    </View>
                    <View style={styles.transactionInfo}>
                      <Text style={styles.transactionType}>{txn.type}</Text>
                      <Text style={styles.transactionParticular}>{txn.particular}</Text>
                      {txn.time && txn.time !== '' && (
                        <Text style={styles.transactionTime}>{txn.time}</Text>
                      )}
                    </View>
                  </View>
                  <Text style={[
                    styles.transactionAmount,
                    txn.amount > 0 ? styles.amountIncome : styles.amountExpense
                  ]}>
                    {txn.amount > 0 ? '+' : '-'}{formatCurrency(txn.amount)}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  backButton: {
    padding: 4,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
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
    backgroundColor: "#DC2626",
  },
  xlsBtn: {
    backgroundColor: "#16A34A",
  },
  actionBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  dateSelectionContainer: {
    backgroundColor: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  dateSelectionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dateSelectionText: {
    fontSize: 14,
    color: "#333",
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
    backgroundColor: "#fff",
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
    borderBottomColor: "#E0E0E0",
  },
  datePickerCancel: {
    fontSize: 16,
    color: "#666",
  },
  datePickerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  datePickerDone: {
    fontSize: 16,
    color: "#DC2626",
    fontWeight: "600",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  emptyStateContainer: {
    flex: 1,
    backgroundColor: "#E0F2FE",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    paddingVertical: 60,
    minHeight: 400,
  },
  emptyStateIconContainer: {
    position: "relative",
    marginBottom: 32,
    width: 120,
    height: 120,
    justifyContent: "center",
    alignItems: "center",
  },
  documentIconBack: {
    position: "absolute",
    top: 10,
    left: 10,
    zIndex: 1,
    opacity: 0.6,
  },
  documentIconFront: {
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: 2,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1E293B",
    marginBottom: 12,
    textAlign: "center",
  },
  emptyStateText: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
  },
  contentContainer: {
    padding: 16,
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
    color: "#64748B",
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
    color: "#DC2626",
    textAlign: "center",
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: "#DC2626",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  summaryContainer: {
    flexDirection: "row",
    margin: 16,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 8,
  },
  summaryValueIncome: {
    fontSize: 16,
    fontWeight: "700",
    color: "#16A34A",
  },
  summaryValueExpense: {
    fontSize: 16,
    fontWeight: "700",
    color: "#DC2626",
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: "700",
  },
  netBalancePositive: {
    color: "#16A34A",
  },
  netBalanceNegative: {
    color: "#DC2626",
  },
  transactionsList: {
    marginHorizontal: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 12,
  },
  transactionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  transactionLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  typeIndicator: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  typeIndicatorIncome: {
    backgroundColor: "#16A34A",
  },
  typeIndicatorExpense: {
    backgroundColor: "#DC2626",
  },
  transactionInfo: {
    flex: 1,
  },
  transactionType: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6B7280",
    marginBottom: 2,
  },
  transactionParticular: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  transactionTime: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 2,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "700",
  },
  amountIncome: {
    color: "#16A34A",
  },
  amountExpense: {
    color: "#DC2626",
  },
});

export default DayBook;