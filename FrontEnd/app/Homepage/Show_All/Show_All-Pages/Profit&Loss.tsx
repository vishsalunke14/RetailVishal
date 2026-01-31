import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  ActivityIndicator,
  StatusBar,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getSaleReportByParams, getCurrentMonthReport } from '@/services/saleService';
import { getPurchaseOrders } from '@/services/purchaseOrderService';
import { getExpenses } from '@/services/expenseService';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import * as Print from 'expo-print';
import { usePeriodRange } from "../hooks/usePeriodRange";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

const RED = '#DC2626';
const GREEN = '#16A34A';
const LIGHT_BG = '#F5F7FA';
const CARD_BG = '#FFFFFF';
const BORDER = '#E2E8F0';
const TEXT_PRIMARY = '#111827';
const TEXT_MUTED = '#6B7280';
const HIGHLIGHT_BG = '#D1FAE5';

const PERIOD_OPTIONS = [
  'This Month',
  'This Year',
  'This Week',
  'This Quarter',
  'This Financial Year',
  'Custom',
] as const;

interface PnLData {
  sales: number;
  saleFA: number;
  creditNote: number;
  purchase: number;
  purchaseFA: number;
  debitNote: number;
  paymentOutDiscount: number;
  openingStock: number;
  closingStock: number;
  openingFAStock: number;
  closingFAStock: number;
  otherDirectExpense: number;
  paymentInDiscount: number;
  gstPayable: number;
  tcsPayable: number;
  tdsPayable: number;
  gstReceivable: number;
  tcsReceivable: number;
  tdsReceivable: number;
  otherIncome: number;
  otherExpense: number;
  loanInterestExpense: number;
  loanProcessingFeeExpense: number;
  chargesOnLoanExpense: number;
}

const ProfitAndLoss: React.FC = () => {
  const { showAlert } = useAppAlert();
  const [showPeriodModal, setShowPeriodModal] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [pnlData, setPnLData] = React.useState<PnLData | null>(null);
  const [error, setError] = React.useState<string | null>(null);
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
    options: Array.from(PERIOD_OPTIONS),
  });

  const fetchPnLData = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let startDate: string;
      let endDate: string;

      if (selectedPeriod === 'This Month') {
        const now = new Date();
        startDate = formatYYYYMMDD(new Date(now.getFullYear(), now.getMonth(), 1));
        endDate = formatYYYYMMDD(now);
      } else {
        const [fromDateStr, toDateStr] = dateRange.includes(' TO ')
          ? dateRange.split(' TO ')
          : [dateRange, dateRange];
        startDate = formatYYYYMMDD(parseDDMMYYYY(fromDateStr));
        endDate = formatYYYYMMDD(parseDDMMYYYY(toDateStr));
      }

      // Fetch all required data
      const [salesData, purchaseOrders, expenses] = await Promise.all([
        selectedPeriod === 'This Month'
          ? getCurrentMonthReport()
          : getSaleReportByParams(startDate, endDate, 'ALL', 'ALL_PARTY'),
        getPurchaseOrders().catch(() => []),
        getExpenses(startDate, endDate).catch(() => []),
      ]);

      // Calculate P&L components
      const totalSales = typeof salesData.totalSale === 'string'
        ? parseFloat(salesData.totalSale)
        : (salesData.totalSale || 0);
      
      const totalPurchases = purchaseOrders.reduce((sum, po) => 
        sum + (po.totalAmount || 0), 0);
      
      const totalExpenses = expenses.reduce((sum, exp) => 
        sum + (exp.amount || 0), 0);

      // Simplified calculations (would need more detailed data for full accuracy)
      const data: PnLData = {
        sales: totalSales,
        saleFA: 0, // TODO: Fetch from API
        creditNote: 0, // TODO: Fetch sale returns
        purchase: totalPurchases,
        purchaseFA: 0, // TODO: Fetch from API
        debitNote: 0, // TODO: Fetch purchase returns
        paymentOutDiscount: 0, // TODO: Calculate from transactions
        openingStock: 0, // TODO: Fetch from inventory
        closingStock: 0, // TODO: Fetch from inventory
        openingFAStock: 0, // TODO: Fetch from inventory
        closingFAStock: 0, // TODO: Fetch from inventory
        otherDirectExpense: totalExpenses,
        paymentInDiscount: 0, // TODO: Calculate from transactions
        gstPayable: 0, // TODO: Calculate from transactions
        tcsPayable: 0, // TODO: Calculate from transactions
        tdsPayable: 0, // TODO: Calculate from transactions
        gstReceivable: 0, // TODO: Calculate from transactions
        tcsReceivable: 0, // TODO: Calculate from transactions
        tdsReceivable: 0, // TODO: Calculate from transactions
        otherIncome: 0, // TODO: Fetch from API
        otherExpense: 0, // TODO: Fetch from API
        loanInterestExpense: 0, // TODO: Fetch from API
        loanProcessingFeeExpense: 0, // TODO: Fetch from API
        chargesOnLoanExpense: 0, // TODO: Fetch from API
      };

      setPnLData(data);
    } catch (err: any) {
      console.error('Error fetching P&L data:', err);
      setError(err.message || 'Failed to load P&L data');
    } finally {
      setLoading(false);
    }
  }, [selectedPeriod, dateRange]);

  React.useEffect(() => {
    fetchPnLData();
  }, [fetchPnLData]);

  const calculateGrossProfit = () => {
    if (!pnlData) return 0;
    const income = pnlData.sales + pnlData.saleFA + pnlData.debitNote + pnlData.paymentOutDiscount;
    const expense = pnlData.creditNote + pnlData.purchase + pnlData.purchaseFA;
    const stockAdjustment = -pnlData.openingStock + pnlData.closingStock - pnlData.openingFAStock + pnlData.closingFAStock;
    return income - expense + stockAdjustment - pnlData.otherDirectExpense - pnlData.paymentInDiscount;
  };

  const calculateNetProfit = () => {
    if (!pnlData) return 0;
    const grossProfit = calculateGrossProfit();
    const taxPayable = pnlData.gstPayable + pnlData.tcsPayable + pnlData.tdsPayable;
    const taxReceivable = pnlData.gstReceivable + pnlData.tcsReceivable + pnlData.tdsReceivable;
    const indirectExpenses = pnlData.otherExpense + pnlData.loanInterestExpense + 
      pnlData.loanProcessingFeeExpense + pnlData.chargesOnLoanExpense;
    return grossProfit - taxPayable + taxReceivable + pnlData.otherIncome - indirectExpenses;
  };

  const handlePdfExport = async () => {
    if (!pnlData) {
      showAlert({
        type: 'info',
        title: 'No Data',
        message: 'No P&L data available to export',
      });
      return;
    }

    try {
      const grossProfit = calculateGrossProfit();
      const netProfit = calculateNetProfit();

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Profit & Loss Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #c6040a; margin-bottom: 10px; }
            .header { margin-bottom: 20px; }
            .summary { background: #f5f5f5; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
            .summary-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
            .section { margin-bottom: 20px; }
            .section-title { font-size: 16px; font-weight: bold; margin-bottom: 10px; color: #333; background: #f0f0f0; padding: 8px; }
            .row { display: flex; justify-content: space-between; padding: 8px; border-bottom: 1px solid #ddd; }
            .row-label { flex: 1; }
            .row-value { flex: 1; text-align: right; }
            .positive { color: #16A34A; }
            .negative { color: #DC2626; }
            .highlight { background: #D1FAE5; padding: 12px; font-weight: bold; margin-top: 10px; }
            .footer { margin-top: 30px; text-align: center; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <h1>Profit & Loss Report</h1>
          <div class="header">
            <p><strong>Period:</strong> ${selectedPeriod}</p>
            <p><strong>Date Range:</strong> ${dateRange}</p>
          </div>
          <div class="summary">
            <div class="summary-row">
              <span><strong>Gross Profit:</strong></span>
              <span class="${grossProfit >= 0 ? 'positive' : 'negative'}">${formatCurrency(grossProfit)}</span>
            </div>
            <div class="summary-row">
              <span><strong>Net Profit:</strong></span>
              <span class="${netProfit >= 0 ? 'positive' : 'negative'}">${formatCurrency(netProfit)}</span>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">Income</div>
            <div class="row">
              <span class="row-label">Sale (+)</span>
              <span class="row-value positive">${formatCurrency(pnlData.sales)}</span>
            </div>
            <div class="row">
              <span class="row-label">Sale FA (+)</span>
              <span class="row-value positive">${formatCurrency(pnlData.saleFA)}</span>
            </div>
            <div class="row">
              <span class="row-label">Payment Out Discount (+)</span>
              <span class="row-value positive">${formatCurrency(pnlData.paymentOutDiscount)}</span>
            </div>
            <div class="row">
              <span class="row-label">Other Income (+)</span>
              <span class="row-value positive">${formatCurrency(pnlData.otherIncome)}</span>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Expenses</div>
            <div class="row">
              <span class="row-label">Cr. Note/Sale Return (-)</span>
              <span class="row-value negative">${formatCurrency(pnlData.creditNote)}</span>
            </div>
            <div class="row">
              <span class="row-label">Purchase (-)</span>
              <span class="row-value negative">${formatCurrency(pnlData.purchase)}</span>
            </div>
            <div class="row">
              <span class="row-label">Purchase FA (-)</span>
              <span class="row-value negative">${formatCurrency(pnlData.purchaseFA)}</span>
            </div>
            <div class="row">
              <span class="row-label">Other Direct Expense (-)</span>
              <span class="row-value negative">${formatCurrency(pnlData.otherDirectExpense)}</span>
            </div>
            <div class="row">
              <span class="row-label">Other Expense (-)</span>
              <span class="row-value negative">${formatCurrency(pnlData.otherExpense)}</span>
            </div>
          </div>

          <div class="highlight">
            <div class="row">
              <span class="row-label">Gross Profit</span>
              <span class="row-value ${grossProfit >= 0 ? 'positive' : 'negative'}">${formatCurrency(grossProfit)}</span>
            </div>
          </div>

          <div class="highlight">
            <div class="row">
              <span class="row-label">Net Profit</span>
              <span class="row-value ${netProfit >= 0 ? 'positive' : 'negative'}">${formatCurrency(netProfit)}</span>
            </div>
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
          dialogTitle: 'Share Profit & Loss Report PDF',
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
    if (!pnlData) {
      showAlert({
        type: 'info',
        title: 'No Data',
        message: 'No P&L data available to export',
      });
      return;
    }

    try {
      const grossProfit = calculateGrossProfit();
      const netProfit = calculateNetProfit();

      const worksheetData: (string | number)[][] = [
        ['Profit & Loss Report'],
        ['Period:', selectedPeriod],
        ['Date Range:', dateRange],
        [],
        ['Summary'],
        ['Gross Profit', grossProfit],
        ['Net Profit', netProfit],
        [],
        ['Income'],
        ['Sale', pnlData.sales],
        ['Sale FA', pnlData.saleFA],
        ['Payment Out Discount', pnlData.paymentOutDiscount],
        ['Other Income', pnlData.otherIncome],
        [],
        ['Expenses'],
        ['Cr. Note/Sale Return', pnlData.creditNote],
        ['Purchase', pnlData.purchase],
        ['Purchase FA', pnlData.purchaseFA],
        ['Other Direct Expense', pnlData.otherDirectExpense],
        ['Other Expense', pnlData.otherExpense],
        [],
        ['Stocks'],
        ['Opening Stock', pnlData.openingStock],
        ['Closing Stock', pnlData.closingStock],
        ['Opening FA Stock', pnlData.openingFAStock],
        ['Closing FA Stock', pnlData.closingFAStock],
        [],
        ['Tax Payable'],
        ['GST Payable', pnlData.gstPayable],
        ['TCS Payable', pnlData.tcsPayable],
        ['TDS Payable', pnlData.tdsPayable],
        [],
        ['Tax Receivable'],
        ['GST Receivable', pnlData.gstReceivable],
        ['TCS Receivable', pnlData.tcsReceivable],
        ['TDS Receivable', pnlData.tdsReceivable],
        [],
        ['Loan Expenses'],
        ['Loan Interest Expense', pnlData.loanInterestExpense],
        ['Loan Processing Fee Expense', pnlData.loanProcessingFeeExpense],
        ['Charges on Loan Expense', pnlData.chargesOnLoanExpense],
        [],
        ['Totals'],
        ['Gross Profit', grossProfit],
        ['Net Profit', netProfit],
      ];

      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'P&L Report');

      const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const fileName = `ProfitLossReport_${timestamp}.xlsx`;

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
          dialogTitle: 'Share Profit & Loss Report Excel',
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

  const handlePeriodSelection = (period: string) => {
    handlePeriodSelect(period);
    setShowPeriodModal(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <StatusBar backgroundColor={CARD_BG} barStyle="dark-content" />
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={TEXT_PRIMARY} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>P&L Report</Text>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[styles.headerChip, styles.pdfChip]}
            onPress={handlePdfExport}
          >
            <Text style={styles.headerChipText}>Pdf</Text>
          </TouchableOpacity>
          {/* <TouchableOpacity
            style={[styles.headerChip, styles.xlsChip]}
            onPress={handleXlsExport}
          >
            <Text style={styles.headerChipText}>xls</Text>
          </TouchableOpacity> */}
        </View>
      </View>

      {/* Period Selection Modal */}
      <Modal
        visible={showPeriodModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowPeriodModal(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowPeriodModal(false)}
        >
          <View style={styles.periodCard}>
            {PERIOD_OPTIONS.map(option => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.periodOptionRow,
                  option === selectedPeriod && styles.periodOptionRowActive,
                ]}
                onPress={() => handlePeriodSelection(option)}
              >
                <Text
                  style={[
                    styles.periodOptionText,
                    option === selectedPeriod && styles.periodOptionTextActive,
                  ]}
                >
                  {option}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* Date Picker */}
      {showCalendar && (
        <>
          {Platform.OS === 'ios' ? (
            <Modal
              visible={showCalendar}
              transparent
              animationType="slide"
              onRequestClose={() => setShowCalendar(false)}
            >
              <Pressable 
                style={styles.datePickerOverlay}
                onPress={() => setShowCalendar(false)}
              >
                <Pressable style={styles.datePickerModalIOS} onPress={(e) => e.stopPropagation()}>
                  <View style={styles.datePickerHeaderIOS}>
                    <TouchableOpacity onPress={() => setShowCalendar(false)}>
                      <Text style={styles.datePickerCancelIOS}>Cancel</Text>
                    </TouchableOpacity>
                    <Text style={styles.datePickerTitleIOS}>
                      Select {selectedDateType === 'from' ? 'From' : 'To'} Date
                    </Text>
                    <TouchableOpacity onPress={() => {
                      handleDatePickerChange({ type: 'set' }, tempSelectedDate);
                      setShowCalendar(false);
                    }}>
                      <Text style={styles.datePickerDoneIOS}>Done</Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={tempSelectedDate}
                    mode="date"
                    display="spinner"
                    onChange={(event, date) => {
                      if (date) setTempSelectedDate(date);
                    }}
                  />
                </Pressable>
              </Pressable>
            </Modal>
          ) : (
            <DateTimePicker
              value={tempSelectedDate}
              mode="date"
              display="default"
              onChange={handleDatePickerChange}
            />
          )}
        </>
      )}

      {/* Filters + Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Filter Row */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={styles.filterDropdown}
            onPress={() => setShowPeriodModal(true)}
          >
            <Text style={styles.filterText} numberOfLines={1}>{selectedPeriod}</Text>
            <Ionicons name="chevron-down" size={16} color={TEXT_MUTED} style={styles.filterCaretIcon} />
          </TouchableOpacity>
          
          {selectedPeriod === 'Custom' && (
            <View style={styles.filterDateRange}>
              <TouchableOpacity 
                style={styles.dateButton}
                onPress={() => handleCalendarPress('from')}
                activeOpacity={0.7}
              >
                <Text style={styles.filterDateText} numberOfLines={1}>{fromDate}</Text>
              </TouchableOpacity>
              <Text style={styles.filterToText}>TO</Text>
              <TouchableOpacity 
                style={styles.dateButton}
                onPress={() => handleCalendarPress('to')}
                activeOpacity={0.7}
              >
                <Text style={styles.filterDateText} numberOfLines={1}>{toDate}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Loading State */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={RED} />
            <Text style={styles.loadingText}>Loading P&L data...</Text>
          </View>
        )}

        {/* Error State */}
        {error && (
          <View style={styles.errorContainer}>
            <Feather name="alert-circle" size={24} color={RED} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchPnLData}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Summary Cards */}
        {!loading && !error && pnlData && (
          <View style={styles.summaryRow}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Gross Profit</Text>
              <Text style={[
                styles.amountPositive,
                calculateGrossProfit() < 0 && styles.amountNegative
              ]}>
                {formatCurrency(calculateGrossProfit())}
              </Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Net Profit</Text>
              <Text style={[
                styles.amountPositive,
                calculateNetProfit() < 0 && styles.amountNegative
              ]}>
                {formatCurrency(calculateNetProfit())}
              </Text>
            </View>
          </View>
        )}

        {/* Table Header */}
        <View style={styles.tableHeader}>
          <Text style={styles.tableHeaderLeft}>Particulars</Text>
          <Text style={styles.tableHeaderRight}>Amount</Text>
        </View>

        {/* Particulars - Sales */}
        {!loading && !error && pnlData && (
          <View style={styles.sectionBlock}>
            <RowPrimary label="Sale (+)" value={formatCurrency(pnlData.sales)} positive />
            <RowPrimary label="Sale FA (+)" value={formatCurrency(pnlData.saleFA)} positive />
            <RowPrimary label="Cr. Note/Sale Return (-)" value={formatCurrency(pnlData.creditNote)} negative />
            <RowPrimary label="Purchase (-)" value={formatCurrency(pnlData.purchase)} negative />
            <RowPrimary label="Purchase FA (-)" value={formatCurrency(pnlData.purchaseFA)} negative />
            <RowPrimary label="Dr. Note/Purchase Return (+)" value={formatCurrency(pnlData.debitNote)} positive />
            <RowPrimary label="Payment Out Discount (+)" value={formatCurrency(pnlData.paymentOutDiscount)} positive />
          </View>
        )}

        {/* Stocks */}
        {!loading && !error && pnlData && (
          <>
            <SectionTitle title="Stocks" />
            <View style={styles.sectionBlock}>
              <RowPrimary label="Opening Stock (-)" value={formatCurrency(pnlData.openingStock)} negative />
              <RowPrimary label="Closing Stock (+)" value={formatCurrency(pnlData.closingStock)} positive />
              <RowPrimary label="Opening FA Stock (-)" value={formatCurrency(pnlData.openingFAStock)} negative />
              <RowPrimary label="Closing FA Stock (+)" value={formatCurrency(pnlData.closingFAStock)} positive />
            </View>

            {/* Direct Expenses */}
            <SectionTitle title="Direct Expenses (-)" />
            <View style={styles.sectionBlock}>
              <RowPrimary label="Other Direct Expense" value={formatCurrency(pnlData.otherDirectExpense)} negative />
              <RowPrimary label="Payment In Discount" value={formatCurrency(pnlData.paymentInDiscount)} negative />
            </View>

            {/* Tax Payable */}
            <SectionTitle title="Tax Payable (-)" />
            <View style={styles.sectionBlock}>
              <RowPrimary label="GST Payable" value={formatCurrency(pnlData.gstPayable)} negative />
              <RowPrimary label="TCS Payable" value={formatCurrency(pnlData.tcsPayable)} negative />
              <RowPrimary label="TDS Payable" value={formatCurrency(pnlData.tdsPayable)} negative />
            </View>

            {/* Tax Receivable */}
            <SectionTitle title="Tax Receivable (+)" />
            <View style={styles.sectionBlock}>
              <RowPrimary label="GST Receivable" value={formatCurrency(pnlData.gstReceivable)} positive />
              <RowPrimary label="TCS Receivable" value={formatCurrency(pnlData.tcsReceivable)} positive />
              <RowPrimary label="TDS Receivable" value={formatCurrency(pnlData.tdsReceivable)} positive />
            </View>

            {/* Gross Profit Row */}
            <View style={styles.highlightRow}>
              <Text style={styles.highlightLabel}>Gross Profit</Text>
              <Text style={[
                styles.highlightAmount,
                calculateGrossProfit() < 0 && styles.amountNegative
              ]}>
                {formatCurrency(calculateGrossProfit())}
              </Text>
            </View>

            {/* Other Income */}
            <SectionTitle title="Other Income (+)" />
            <View style={styles.sectionBlock}>
              <RowPrimary label="Other Income" value={formatCurrency(pnlData.otherIncome)} positive />
            </View>

            {/* Indirect Expenses */}
            <SectionTitle title="Indirect Expenses (-)" />
            <View style={styles.sectionBlock}>
              <RowPrimary label="Other Expense" value={formatCurrency(pnlData.otherExpense)} negative />
              <RowPrimary label="Loan Interest Expense" value={formatCurrency(pnlData.loanInterestExpense)} negative />
              <RowPrimary label="Loan Processing Fee Expense" value={formatCurrency(pnlData.loanProcessingFeeExpense)} negative />
              <RowPrimary label="Charges on Loan Expense" value={formatCurrency(pnlData.chargesOnLoanExpense)} negative />
            </View>

            {/* Net Profit Row */}
            <View style={[styles.highlightRow, styles.highlightBottom]}>
              <Text style={styles.highlightLabel}>Net Profit</Text>
              <Text style={[
                styles.highlightAmount,
                calculateNetProfit() < 0 && styles.amountNegative
              ]}>
                {formatCurrency(calculateNetProfit())}
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

interface RowProps {
  label: string;
  value: string;
  positive?: boolean;
  negative?: boolean;
}

const RowPrimary: React.FC<RowProps> = ({ label, value, positive, negative }) => {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text
        style={[
          styles.rowAmount,
          positive && styles.amountPositive,
          negative && styles.amountNegative,
        ]}
      >
        {value}
      </Text>
    </View>
  );
};

interface SectionTitleProps {
  title: string;
}

const SectionTitle: React.FC<SectionTitleProps> = ({ title }) => (
  <View style={styles.sectionTitleContainer}>
    <Text style={styles.sectionTitleText}>{title}</Text>
  </View>
);

export default ProfitAndLoss;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: CARD_BG,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: CARD_BG,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    padding: 4,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: TEXT_PRIMARY,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    minWidth: 44,
    alignItems: 'center',
  },
  pdfChip: {
    backgroundColor: RED,
  },
  xlsChip: {
    backgroundColor: GREEN,
    marginLeft: 8,
  },
  headerChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
    backgroundColor: LIGHT_BG,
  },
  scrollContent: {
    paddingBottom: 40,
    flexGrow: 1,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD_BG,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 50,
  },
  filterDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 100,
    maxWidth: 120,
    marginRight: 8,
  },
  filterText: {
    fontSize: 14,
    color: TEXT_PRIMARY,
    flex: 1,
  },
  filterCaretIcon: {
    marginLeft: 4,
  },
  filterIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  filterDateRange: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-start',
    gap: 4,
  },
  dateButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: LIGHT_BG,
    minWidth: 80,
    alignItems: 'center',
  },
  filterDateText: {
    fontSize: 13,
    color: TEXT_PRIMARY,
    fontWeight: '500',
  },
  filterToText: {
    marginHorizontal: 4,
    fontSize: 12,
    color: TEXT_MUTED,
    fontWeight: '600',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 12,
    backgroundColor: LIGHT_BG,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: CARD_BG,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER,
    marginRight: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  summaryLabel: {
    fontSize: 14,
    color: TEXT_MUTED,
    marginBottom: 6,
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: CARD_BG,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
  },
  tableHeaderLeft: {
    fontSize: 14,
    fontWeight: '600',
    color: TEXT_MUTED,
  },
  tableHeaderRight: {
    fontSize: 14,
    fontWeight: '600',
    color: TEXT_MUTED,
  },
  sectionBlock: {
    backgroundColor: CARD_BG,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowLabel: {
    fontSize: 14,
    color: TEXT_PRIMARY,
  },
  rowAmount: {
    fontSize: 14,
    color: TEXT_MUTED,
  },
  amountPositive: {
    color: GREEN,
  },
  amountNegative: {
    color: RED,
  },
  sectionTitleContainer: {
    backgroundColor: CARD_BG,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 8,
  },
  sectionTitleText: {
    fontSize: 15,
    fontWeight: '700',
    color: TEXT_PRIMARY,
  },
  highlightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: HIGHLIGHT_BG,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
  },
  highlightBottom: {
    marginTop: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    marginBottom: 8,
  },
  highlightLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: GREEN,
  },
  highlightAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: GREEN,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: 80,
  },
  periodCard: {
    width: '80%',
    backgroundColor: CARD_BG,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  periodOptionRow: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  periodOptionRowActive: {
    backgroundColor: HIGHLIGHT_BG,
  },
  periodOptionText: {
    fontSize: 14,
    color: TEXT_PRIMARY,
  },
  periodOptionTextActive: {
    fontWeight: '700',
    color: GREEN,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: TEXT_MUTED,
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
    color: RED,
    fontWeight: '500',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: RED,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  datePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  datePickerModalIOS: {
    backgroundColor: CARD_BG,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  datePickerHeaderIOS: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  datePickerCancelIOS: {
    fontSize: 16,
    color: TEXT_MUTED,
  },
  datePickerTitleIOS: {
    fontSize: 18,
    fontWeight: '600',
    color: TEXT_PRIMARY,
  },
  datePickerDoneIOS: {
    fontSize: 16,
    color: GREEN,
    fontWeight: '600',
  },
});


