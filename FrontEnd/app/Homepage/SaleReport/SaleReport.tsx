import { Feather, Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import * as Sharing from 'expo-sharing';
import * as React from "react";
import {
    ActivityIndicator,
    Modal,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as XLSX from 'xlsx';
import { getCurrentMonthReport, getSaleReport, SalesReportResponseDTO } from "../../../services/saleService";
import ExcelOptionsModal from "./Model/ExcelOptionsModal";
import FiltersModal from "./Model/FiltersModal";
import PdfOptionsModal from "./Model/PdfOptionsModal";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

const periodOptions = ['Today', 'This Week', 'This Month', 'This Quarter', 'This Financial Year', 'Custom'];

const parseDDMMYYYY = (s: string) => {
    const [dd, mm, yyyy] = s.split('/');
    const d = parseInt(dd || '1', 10);
    const m = parseInt(mm || '1', 10) - 1;
    const y = parseInt(yyyy || '1970', 10);
    return new Date(y, m, d);
};

const formatDDMMYYYY = (d: Date) => d.toLocaleDateString('en-GB');

const formatYYYYMMDD = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const formatCurrency = (value: string | number | undefined) => {
    if (value === undefined || value === null) return '₹ 0.00';
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    return `₹ ${numValue.toFixed(2)}`;
};

const calculateDateRange = (periodLabel: string, currentRange: string): string => {
    const today = new Date();
    const endDate = new Date(today);
    let startDate: Date;

    switch (periodLabel) {
        case 'Today':
            startDate = new Date(today);
            break;
        case 'This Week':
            startDate = new Date(today);
            {
                const day = startDate.getDay();
                const diff = startDate.getDate() - day + (day === 0 ? -6 : 1);
                startDate.setDate(diff);
            }
            break;
        case 'This Month':
            startDate = new Date(today.getFullYear(), today.getMonth(), 1);
            break;
        case 'This Quarter': {
            const quarter = Math.floor(today.getMonth() / 3);
            startDate = new Date(today.getFullYear(), quarter * 3, 1);
            break;
        }
        case 'This Financial Year': {
            const currentMonth = today.getMonth();
            const currentYear = today.getFullYear();
            startDate = currentMonth < 3 ? new Date(currentYear - 1, 3, 1) : new Date(currentYear, 3, 1);
            break;
        }
        default:
            return currentRange; // Keep current range for Custom
    }

    return `${formatDDMMYYYY(startDate)} TO ${formatDDMMYYYY(endDate)}`;
};

const SaleReport = () => {
    const { showAlert } = useAppAlert();

    // Local state for modal and date selection
    const [showPeriodModal, setShowPeriodModal] = React.useState(false);
    const [selectedPeriod, setSelectedPeriod] = React.useState('This Month');
    const [dateRange, setDateRange] = React.useState('01/10/2025 TO 04/10/2025');
    const [showFiltersModal, setShowFiltersModal] = React.useState(false);
    const [showPdfOptionsModal, setShowPdfOptionsModal] = React.useState(false);
    const [showExcelOptionsModal, setShowExcelOptionsModal] = React.useState(false);
    const [showCalendar, setShowCalendar] = React.useState(false);
    const [selectedDateType, setSelectedDateType] = React.useState<'from' | 'to'>('from');
    const [tempSelectedDate, setTempSelectedDate] = React.useState<Date>(new Date());
    const [initialFilterTab, setInitialFilterTab] = React.useState<'By Txns Type' | 'By Party'>('By Txns Type');
    const [selectedTxnsType, setSelectedTxnsType] = React.useState('Sale & Cr.Note');
    const [selectedParty, setSelectedParty] = React.useState('All Party');

    // API state
    const [reportData, setReportData] = React.useState<SalesReportResponseDTO | null>(null);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    // Fetch report data
    const fetchReportData = React.useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            // Check if "This Month" is selected
            if (selectedPeriod === 'This Month') {
                const data = await getCurrentMonthReport();
                setReportData(data);
            } else {
                // Parse date range
                const [fromDateStr, toDateStr] = dateRange.includes(' TO ')
                    ? dateRange.split(' TO ')
                    : [dateRange, dateRange];

                const startDate = formatYYYYMMDD(parseDDMMYYYY(fromDateStr));
                const endDate = formatYYYYMMDD(parseDDMMYYYY(toDateStr));

                // Map UI filters to API values
                const transactionType = selectedTxnsType === 'Sale & Cr.Note' ? 'ALL' : selectedTxnsType.toUpperCase();
                const partyFilter = selectedParty === 'All Party' ? 'ALL_PARTY' : selectedParty;

                const data = await getSaleReport({
                    startDate,
                    endDate,
                    transactionType,
                    partyFilter,
                });

                setReportData(data);
            }
        } catch (err: any) {
            console.error('Error fetching report:', err);
            setError(err.message || 'Failed to fetch report data');
        } finally {
            setLoading(false);
        }
    }, [selectedPeriod, dateRange, selectedTxnsType, selectedParty]);

    // Fetch data when the screen comes into focus and when filters change
    useFocusEffect(
        React.useCallback(() => {
            fetchReportData();
        }, [fetchReportData])
    );

    // Callback for ExcelOptionsModal
    const handleExcelOption = async (option: string) => {
        setShowExcelOptionsModal(false);
        
        if (!reportData) {
            showAlert({
              type: 'info',
              title: 'No Data',
              message: 'No data available to export',
            });
            return;
        }

        try {
            if (option === 'Export to Excel') {
                // Prepare worksheet data
                const worksheetData: (string | number)[][] = [
                    // Header row
                    ['Sale Report'],
                    ['Period:', selectedPeriod],
                    ['Date Range:', dateRange],
                    ['Transaction Type:', selectedTxnsType],
                    ['Party:', selectedParty],
                    [],
                    ['Summary'],
                    ['No of Transactions', 'Total Sale', 'Balance Due'],
                    [
                        reportData.noOfTransaction || 0,
                        typeof reportData.totalSale === 'string' ? parseFloat(reportData.totalSale) : (reportData.totalSale || 0),
                        typeof reportData.balanceDue === 'string' ? parseFloat(reportData.balanceDue) : (reportData.balanceDue || 0),
                    ],
                    [],
                    ['Transactions'],
                    ['Customer Name', 'Ref No', 'Date', 'Amount', 'Balance'],
                ];

                // Add transaction rows
                (reportData.transactions || []).forEach((txn) => {
                    worksheetData.push([
                        txn.customerName || 'N/A',
                        txn.refNo || 'N/A',
                        txn.date ? new Date(txn.date).toLocaleDateString('en-GB') : 'N/A',
                        typeof txn.amount === 'string' ? parseFloat(txn.amount) : (txn.amount || 0),
                        typeof txn.balance === 'string' ? parseFloat(txn.balance) : (txn.balance || 0),
                    ]);
                });

                // Create workbook and worksheet
                const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
                const workbook = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(workbook, worksheet, 'Sale Report');

                // Generate Excel file
                const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
                const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
                const fileName = `SaleReport_${timestamp}.xlsx`;

                const fileUri = `${(FileSystem as any).cacheDirectory}${fileName}`;

                await FileSystem.writeAsStringAsync(fileUri, base64, {
                    encoding: 'base64',
                });


                // Share the file
                if (await Sharing.isAvailableAsync()) {
                    await Sharing.shareAsync(fileUri, {
                        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                        dialogTitle: 'Share Sale Report Excel',
                        UTI: 'com.microsoft.excel.xlsx',
                    });
                } else {
                    showAlert({
                      type: 'success',
                      title: 'Success',
                      message: `Excel file saved at: ${fileUri}`,
                    });
                }
            } else if (option === 'Share Excel') {
                // Same as export but directly share
                await handleExcelOption('Export to Excel');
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

    // Callback for PdfOptionsModal
    const handlePdfOption = async (option: string) => {
        setShowPdfOptionsModal(false);
        
        if (!reportData) {
            showAlert({
              type: 'info',
              title: 'No Data',
              message: 'No data available to export',
            });
            return;
        }

        try {
            if (option === 'Export PDF' || option === 'Share PDF' || option === 'Print PDF') {
                // Generate HTML content for PDF
                const transactionsHtml = (reportData.transactions || []).map((txn, index) => `
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
                        <td style="padding: 8px; border: 1px solid #ddd;">${txn.customerName || 'N/A'}</td>
                        <td style="padding: 8px; border: 1px solid #ddd;">${txn.refNo || 'N/A'}</td>
                        <td style="padding: 8px; border: 1px solid #ddd;">${txn.date ? new Date(txn.date).toLocaleDateString('en-GB') : 'N/A'}</td>
                        <td style="padding: 8px; border: 1px solid #ddd;">${formatCurrency(txn.amount)}</td>
                        <td style="padding: 8px; border: 1px solid #ddd;">${formatCurrency(txn.balance)}</td>
                    </tr>
                `).join('');

                const html = `
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <meta charset="utf-8">
                        <title>Sale Report</title>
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
                        <h1>Sale Report</h1>
                        <div class="header">
                            <p><strong>Period:</strong> ${selectedPeriod}</p>
                            <p><strong>Date Range:</strong> ${dateRange}</p>
                            <p><strong>Transaction Type:</strong> ${selectedTxnsType}</p>
                            <p><strong>Party:</strong> ${selectedParty}</p>
                        </div>
                        <div class="summary">
                            <div class="summary-row">
                                <span><strong>No of Transactions:</strong></span>
                                <span>${reportData.noOfTransaction || 0}</span>
                            </div>
                            <div class="summary-row">
                                <span><strong>Total Sale:</strong></span>
                                <span>${formatCurrency(reportData.totalSale)}</span>
                            </div>
                            <div class="summary-row">
                                <span><strong>Balance Due:</strong></span>
                                <span>${formatCurrency(reportData.balanceDue)}</span>
                            </div>
                        </div>
                        <table>
                            <thead>
                                <tr>
                                    <th>S.No</th>
                                    <th>Customer Name</th>
                                    <th>Ref No</th>
                                    <th>Date</th>
                                    <th>Amount</th>
                                    <th>Balance</th>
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

                // Handle different PDF options
                if (option === 'Print PDF') {
                    // Open printer selection dialog
                    try {
                        await Print.printAsync({ 
                            html,
                            // Optional: Add print options for better control
                            ...(Platform.OS === 'ios' && {
                                // iOS specific options
                                useMarkupFormatter: true,
                            }),
                        });
                    } catch (printError: any) {
                        console.error('Print error:', printError);
                        // If print fails, offer to save as PDF instead
                        showAlert({
                          type: 'error',
                          title: 'Print Error',
                          message: 'Unable to open print dialog. Would you like to save as PDF instead?',
                          primaryLabel: 'Save PDF',
                          onPrimaryPress: async () => {
                            try {
                              const { uri } = await Print.printToFileAsync({ html });
                              if (await Sharing.isAvailableAsync()) {
                                await Sharing.shareAsync(uri, {
                                  mimeType: 'application/pdf',
                                  dialogTitle: 'Share Sale Report PDF',
                                });
                              } else {
                                showAlert({
                                  type: 'success',
                                  title: 'Success',
                                  message: `PDF saved at: ${uri}`,
                                });
                              }
                            } catch (saveError) {
                              console.error('Save PDF error:', saveError);
                              showAlert({
                                type: 'error',
                                title: 'Error',
                                message: 'Failed to save PDF file.',
                              });
                            }
                          },
                          secondaryLabel: 'Cancel',
                        });
                    }
                } else if (option === 'Export PDF') {
                    // Generate PDF file and save/share
                    const { uri } = await Print.printToFileAsync({ html });
                    if (await Sharing.isAvailableAsync()) {
                        await Sharing.shareAsync(uri, {
                            mimeType: 'application/pdf',
                            dialogTitle: 'Share Sale Report PDF',
                        });
                    } else {
                        showAlert({
                          type: 'success',
                          title: 'Success',
                          message: `PDF saved at: ${uri}`,
                        });
                    }
                } else if (option === 'Share PDF') {
                    // Generate PDF file and share directly
                    const { uri } = await Print.printToFileAsync({ html });
                    if (await Sharing.isAvailableAsync()) {
                        await Sharing.shareAsync(uri, {
                            mimeType: 'application/pdf',
                            dialogTitle: 'Share Sale Report PDF',
                        });
                    } else {
                        showAlert({
                          type: 'error',
                          title: 'Error',
                          message: 'Sharing is not available on this device.',
                        });
                    }
                }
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

    // Callback for FiltersModal
    const handleApplyFilters = (filters: { txnsType: string; party: string }) => {
        setSelectedTxnsType(filters.txnsType);
        setSelectedParty(filters.party);
        setShowFiltersModal(false);
    };

    // Handle filter tag click
    const handleFilterTagClick = (type: 'txnsType' | 'party') => {
        if (type === 'txnsType') {
            setInitialFilterTab('By Txns Type');
        } else {
            setInitialFilterTab('By Party');
        }
        setShowFiltersModal(true);
    };

    // Handle filter tag removal
    const handleRemoveFilter = (type: 'txnsType' | 'party') => {
        if (type === 'txnsType') {
            setSelectedTxnsType('Sale & Cr.Note');
        } else {
            setSelectedParty('All Party');
        }
    };

    // Parse date range for display
    const [fromDate, toDate] = dateRange.includes(' TO ')
        ? dateRange.split(' TO ')
        : [dateRange, dateRange];

    // Calculate date range for period options
    // Handle period selection
    const handlePeriodSelect = (period: string) => {
        if (period === 'Custom') {
            setSelectedPeriod('Custom');
            setShowPeriodModal(false);
            return;
        }
        const range = calculateDateRange(period, dateRange);
        setSelectedPeriod(period);
        setDateRange(range);
        setShowPeriodModal(false);
    };

    // Handle date picker changes
    const handleDatePickerChange = (event: any, picked?: Date) => {
        if (Platform.OS === 'android') {
            setShowCalendar(false);
        }
        if (event?.type === 'dismissed' || !picked) {
            return;
        }

        const chosenDate = picked;
        const [currentFromStr, currentToStr] = dateRange.includes(' TO ')
            ? dateRange.split(' TO ')
            : [dateRange, dateRange];

        let fromDate = parseDDMMYYYY(currentFromStr);
        let toDate = parseDDMMYYYY(currentToStr);

        if (selectedDateType === 'from') {
            fromDate = chosenDate;
            // If the new 'from' date is after the 'to' date, set 'to' date to be the same as 'from' date.
            if (fromDate > toDate) {
                toDate = fromDate;
            }
        } else { // selectedDateType === 'to'
            toDate = chosenDate;
            // If the new 'to' date is before the 'from' date, set 'from' date to be the same as 'to' date.
            if (toDate < fromDate) {
                fromDate = toDate;
            }
        }

        setDateRange(`${formatDDMMYYYY(fromDate)} TO ${formatDDMMYYYY(toDate)}`);
        setSelectedPeriod('Custom'); // Set period to custom when a date is manually picked
        setTempSelectedDate(chosenDate);
    };


    // Handle calendar button press
    const handleCalendarPress = (type: 'from' | 'to') => {
        setSelectedDateType(type);
        const [currentFromDate, currentToDate] = dateRange.includes(' TO ')
            ? dateRange.split(' TO ')
            : [dateRange, dateRange];
        setTempSelectedDate(parseDDMMYYYY(type === 'from' ? currentFromDate : currentToDate));
        setShowCalendar(true);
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
                <Text style={styles.headerTitle}>Sale Report</Text>
                <View style={styles.headerActions}>
                    <TouchableOpacity style={[styles.actionBtn, styles.pdfBtn]} onPress={() => setShowPdfOptionsModal(true)}>
                        <Text style={styles.actionBtnText}>Pdf</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionBtn, styles.xlsBtn]} onPress={() => setShowExcelOptionsModal(true)}>
                        <Text style={styles.actionBtnText}>xls</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.separator} />

            {/* Show ExcelOptionsModal bottom sheet */}
            {showExcelOptionsModal && (
                <ExcelOptionsModal
                    visible={showExcelOptionsModal}
                    onClose={() => setShowExcelOptionsModal(false)}
                    onSelect={handleExcelOption}
                />
            )}

            {/* Show PdfOptionsModal bottom sheet */}
            {showPdfOptionsModal && (
                <PdfOptionsModal
                    visible={showPdfOptionsModal}
                    onClose={() => setShowPdfOptionsModal(false)}
                    onSelect={handlePdfOption}
                />
            )}

            {/* Period Selection Modal */}
            <Modal
                visible={showPeriodModal}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setShowPeriodModal(false)}
            >
                <View style={styles.periodModalOverlay}>
                    <TouchableOpacity 
                        style={styles.periodModalBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowPeriodModal(false)}
                    />
                    <View style={styles.periodModalContent}>
                        <View style={styles.periodModalHeader}>
                            <Text style={styles.periodModalTitle}>Select Period</Text>
                            <TouchableOpacity onPress={() => setShowPeriodModal(false)}>
                                <Ionicons name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.periodOptionsList}>
                            {periodOptions.map((option) => (
                                <TouchableOpacity
                                    key={option}
                                    style={[
                                        styles.periodOptionItem,
                                        selectedPeriod === option && styles.periodOptionSelected
                                    ]}
                                    onPress={() => handlePeriodSelect(option)}
                                >
                                    <Text style={[
                                        styles.periodOptionText,
                                        selectedPeriod === option && styles.periodOptionTextSelected
                                    ]}>
                                        {option}
                                    </Text>
                                    {selectedPeriod === option && (
                                        <Ionicons name="checkmark" size={20} color="#c6040a" />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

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
                <View style={styles.dateRangeContainer}>
                    <TouchableOpacity 
                        style={styles.dropdown}
                        onPress={() => setShowPeriodModal(true)}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.dropdownText} numberOfLines={1}>{selectedPeriod}</Text>
                        <Ionicons name="chevron-down" size={16} color="#c6040a" />
                    </TouchableOpacity>
                    <View style={styles.dateInputContainer}>
                        <TouchableOpacity
                            style={styles.dateInput}
                            onPress={() => handleCalendarPress('from')}
                            activeOpacity={0.7}
                        >
                            <Ionicons name="calendar-outline" size={16} color="#c6040a" />
                            <Text style={styles.dateText} numberOfLines={1}>{fromDate}</Text>
                        </TouchableOpacity>
                        <Text style={styles.toText}>TO</Text>
                        <TouchableOpacity
                            style={styles.dateInput}
                            onPress={() => handleCalendarPress('to')}
                            activeOpacity={0.7}
                        >
                            <Ionicons name="calendar-outline" size={16} color="#c6040a" />
                            <Text style={styles.dateText} numberOfLines={1}>{toDate}</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Filters Section - Simplified */}
                {(selectedTxnsType !== 'Sale & Cr.Note' || selectedParty !== 'All Party') && (
                    <View style={styles.filtersSection}>
                        <View style={styles.filterTags}>
                            {selectedTxnsType !== 'Sale & Cr.Note' && (
                                <TouchableOpacity
                                    style={styles.filterTag}
                                    onPress={() => handleFilterTagClick('txnsType')}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.filterTagText}>{selectedTxnsType}</Text>
                                    <TouchableOpacity
                                        onPress={() => handleRemoveFilter('txnsType')}
                                        style={styles.closeIconContainer}
                                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                    >
                                        <Feather name="x" size={12} color="#c6040a" />
                                    </TouchableOpacity>
                                </TouchableOpacity>
                            )}
                            {selectedParty !== 'All Party' && (
                                <TouchableOpacity
                                    style={styles.filterTag}
                                    onPress={() => handleFilterTagClick('party')}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.filterTagText}>{selectedParty}</Text>
                                    <TouchableOpacity
                                        onPress={() => handleRemoveFilter('party')}
                                        style={styles.closeIconContainer}
                                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                    >
                                        <Feather name="x" size={12} color="#c6040a" />
                                    </TouchableOpacity>
                                </TouchableOpacity>
                            )}
                        </View>
                        <TouchableOpacity
                            style={styles.filtersButton}
                            onPress={() => {
                                setInitialFilterTab('By Txns Type');
                                setShowFiltersModal(true);
                            }}
                        >
                            <Feather name="filter" size={14} color="#c6040a" />
                            <Text style={styles.filtersButtonText}>Filters</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Show FiltersModal bottom sheet */}
                {showFiltersModal && (
                    <FiltersModal
                        visible={showFiltersModal}
                        onClose={() => setShowFiltersModal(false)}
                        onApply={handleApplyFilters}
                        initialTab={initialFilterTab}
                        initialTxnsType={selectedTxnsType}
                        initialParty={selectedParty}
                    />
                )}

                {/* Add Filter Button when no filters applied */}
                {(selectedTxnsType === 'Sale & Cr.Note' && selectedParty === 'All Party') && (
                    <View style={styles.filtersSection}>
                        <TouchableOpacity
                            style={styles.filtersButton}
                            onPress={() => {
                                setInitialFilterTab('By Txns Type');
                                setShowFiltersModal(true);
                            }}
                        >
                            <Feather name="filter" size={14} color="#c6040a" />
                            <Text style={styles.filtersButtonText}>Add Filters</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Loading State */}
                {loading && (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#c6040a" />
                        <Text style={styles.loadingText}>Loading report...</Text>
                    </View>
                )}

                {/* Error State */}
                {error && (
                    <View style={styles.errorContainer}>
                        <Feather name="alert-circle" size={24} color="#DC2626" />
                        <Text style={styles.errorText}>{error}</Text>
                        <TouchableOpacity style={styles.retryButton} onPress={fetchReportData}>
                            <Text style={styles.retryButtonText}>Retry</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Data Display */}
                {!loading && !error && reportData && (
                    <>
                        {/* Summary Cards */}
                        <View style={styles.summaryContainer}>
                            <View style={[styles.summaryCard, styles.leftCard]}>
                                <Text style={styles.summaryLabel}>No of Txns</Text>
                                <Text style={styles.summaryValue}>{reportData.noOfTransaction}</Text>
                            </View>
                            <View style={styles.summaryCard}>
                                <Text style={styles.summaryLabel}>Total Sale</Text>
                                <Text style={styles.summaryValue}>{formatCurrency(reportData.totalSale)}</Text>
                            </View>
                            <View style={[styles.summaryCard, styles.rightCard]}>
                                <Text style={styles.summaryLabel}>Balance Due</Text>
                                <Text style={styles.balanceValue}>{formatCurrency(reportData.balanceDue)}</Text>
                            </View>
                        </View>

                        {/* Transaction List */}
                        <View style={styles.transactionList}>
                            {reportData.transactions && reportData.transactions.length > 0 ? (
                                reportData.transactions.map((transaction, index) => (
                                    <TouchableOpacity
                                        key={transaction.id || index}
                                        style={styles.transactionCard}
                                        onPress={() => {
                                            router.push({
                                                pathname: '/Homepage/SaleReport/SaleTransactionDetail',
                                                params: { transactionId: transaction.id },
                                            } as any);
                                        }}
                                    >
                                        <View style={styles.transactionHeader}>
                                            <Text style={styles.customerName}>{transaction.customerName || 'N/A'}</Text>
                                            <View style={styles.transactionRight}>
                                                <Text style={styles.transactionId}>{transaction.refNo || 'N/A'}</Text>
                                                <Text style={styles.transactionDate}>
                                                    {transaction.date ? new Date(transaction.date).toLocaleDateString('en-GB', {
                                                        day: '2-digit',
                                                        month: 'short',
                                                        year: '2-digit'
                                                    }).toUpperCase() : 'N/A'}
                                                </Text>
                                            </View>
                                        </View>
                                        <View style={styles.divider} />
                                        <View style={styles.transactionFooter}>
                                            <View style={styles.amountSection}>
                                                <Text style={styles.amountLabel}>Amount</Text>
                                                <Text style={styles.amountValue}>{formatCurrency(transaction.amount)}</Text>
                                            </View>
                                            <View style={styles.amountSection}>
                                                <Text style={styles.amountLabel}>Balance</Text>
                                                <Text style={styles.amountValue}>{formatCurrency(transaction.balance)}</Text>
                                            </View>
                                        </View>
                                    </TouchableOpacity>
                                ))
                            ) : (
                                <View style={styles.emptyState}>
                                    <Feather name="inbox" size={48} color="#9aa0a6" />
                                    <Text style={styles.emptyStateText}>No transactions found</Text>
                                </View>
                            )}
                        </View>
                    </>
                )}

                {/* Extra spacing for bottom */}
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

    /* Header */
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

    /* Content */
    content: {
        flex: 1,
        backgroundColor: "#F5F5F5"
    },

    /* Date Range */
    dateRangeContainer: {
        backgroundColor: "#fff",
        margin: 16,
        borderRadius: 8,
        padding: 12,
        borderWidth: 1,
        borderColor: "#e0e0e0",
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    dropdown: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderWidth: 1,
        borderColor: "#e0e0e0",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        minWidth: 120,
        backgroundColor: "#fff",
        height: 40,
    },
    dropdownText: {
        fontSize: 12,
        color: "#333",
        flex: 1,
        fontWeight: "500",
        marginRight: 8,
    },
    dateInputContainer: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
        gap: 8,
        justifyContent: "space-between",
    },
    dateInput: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#e0e0e0",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        flex: 1,
        backgroundColor: "#fff",
        gap: 6,
        height: 40,
        justifyContent: "flex-start",
    },
    dateText: {
        fontSize: 12,
        color: "#333",
        fontWeight: "500",
        flex: 1,
    },
    toText: {
        fontSize: 12,
        color: "#9aa0a6",
        fontWeight: "500",
        width: 28,
        textAlign: "center",
    },

    /* Filters */
    filtersSection: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginHorizontal: 16,
        marginTop: 8,
        marginBottom: 12,
        gap: 8,
    },
    filtersButton: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#c6040a",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: "#fff",
        gap: 6,
    },
    filtersButtonText: {
        fontSize: 12,
        color: "#c6040a",
        fontWeight: "600"
    },

    /* Filter Tags */
    filterTags: {
        flexDirection: "row",
        flexWrap: "wrap",
        flex: 1,
        gap: 8,
    },
    filterTag: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#fff5f5",
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: "#ffb3b3",
    },
    filterTagText: {
        fontSize: 12,
        color: "#c6040a",
        fontWeight: "500",
        flex: 1,
    },
    closeIconContainer: {
        marginLeft: 6,
        padding: 2,
    },

    /* Loading State */
    loadingContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: '#9aa0a6',
        fontWeight: '500',
    },

    /* Error State */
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

    /* Empty State */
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

    /* Summary Cards */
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
    balanceValue: {
        fontSize: 14,
        fontWeight: "700",
        color: "#16A34A"
    },

    /* Transaction List */
    transactionList: {
        marginHorizontal: 16,
        marginBottom: 20
    },
    transactionCard: {
        backgroundColor: "#fff",
        borderRadius: 8,
        padding: 16,
        borderWidth: 1,
        borderColor: "#e0e0e0",
        marginBottom: 12,
    },
    transactionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: 12,
    },
    customerName: {
        fontSize: 14,
        fontWeight: "600",
        color: "#333",
        flex: 1
    },
    transactionRight: {
        alignItems: "flex-end",
    },
    transactionId: {
        fontSize: 12,
        color: "#c6040a",
        fontWeight: "600",
        marginBottom: 2
    },
    transactionDate: {
        fontSize: 10,
        color: "#9aa0a6",
        fontWeight: "500"
    },
    divider: {
        height: 1,
        backgroundColor: "#f0f0f0",
        marginBottom: 12,
    },
    transactionFooter: {
        flexDirection: "row",
        justifyContent: "space-between",
    },
    amountSection: {
        alignItems: "flex-start"
    },
    amountLabel: {
        fontSize: 10,
        color: "#9aa0a6",
        marginBottom: 4,
        fontWeight: "500"
    },
    amountValue: {
        fontSize: 12,
        fontWeight: "600",
        color: "#333"
    },
    bottomSpacing: {
        height: 20,
    },

    /* Period Selection Modal */
    periodModalOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
        zIndex: 1000,
    },
    periodModalBackdrop: {
        flex: 1,
        width: '100%',
    },
    periodModalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        paddingBottom: 20,
        maxHeight: '60%',
    },
    periodModalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    periodModalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1F2937',
    },
    periodOptionsList: {
        paddingTop: 8,
    },
    periodOptionItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    periodOptionSelected: {
        backgroundColor: '#FEF2F2',
    },
    periodOptionText: {
        fontSize: 16,
        color: '#374151',
        fontWeight: '400',
    },
    periodOptionTextSelected: {
        color: '#c6040a',
        fontWeight: '600',
    },
});

export default SaleReport;
