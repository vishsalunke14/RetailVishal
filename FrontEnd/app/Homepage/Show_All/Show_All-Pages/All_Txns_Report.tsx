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
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import * as Print from 'expo-print';
import { getAllTransactions, AllTransactionsListDto } from "@/services/allTransactionService"; 
import { usePeriodRange } from "../hooks/usePeriodRange";
import DateRangeRow from "../components/DateRangeRow";
import PeriodOptionsModal from "../components/PeriodOptionsModal";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

// Updated type definition to match DTO and allow flexibility
type UnifiedTransaction = {
    id: string;
    type: string; 
    partyName: string;
    refNo?: string;
    date: string;
    amount: number;
    balance?: number;
    status?: string;
    category?: string;
};

const AllTxnsReport = () => {
    const { showAlert } = useAppAlert();
    // Local state for modal and date selection
    const [showPeriodModal, setShowPeriodModal] = React.useState(false);
    const [selectedTxnsType, setSelectedTxnsType] = React.useState('All Transactions');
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

    // API state
    const [masterTransactions, setMasterTransactions] = React.useState<UnifiedTransaction[]>([]); // Store data for the selected DATE range
    const [displayedTransactions, setDisplayedTransactions] = React.useState<UnifiedTransaction[]>([]); // Store data filtered by TYPE
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    // Summary state
    const [summary, setSummary] = React.useState({
        totalTransactions: 0,
        totalAmount: 0,
        totalBalance: 0,
    });

    // 1. Fetch data from API whenever Date Range changes
    const fetchTransactions = React.useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            // Determine Start and End dates for API
            let startDateStr: string;
            let endDateStr: string;

            if (selectedPeriod === 'This Month') {
                const now = new Date();
                const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
                startDateStr = formatYYYYMMDD(firstDay);
                endDateStr = formatYYYYMMDD(now);
            } else {
                const [fromDateStr, toDateStr] = dateRange.includes(' TO ')
                    ? dateRange.split(' TO ')
                    : [dateRange, dateRange];
                
                const start = parseDDMMYYYY(fromDateStr);
                const end = parseDDMMYYYY(toDateStr);
                startDateStr = formatYYYYMMDD(start);
                endDateStr = formatYYYYMMDD(end);
            }
            
            // Call API with date params
            const response = await getAllTransactions(startDateStr, endDateStr);
            
            // Map DTO to UnifiedTransaction
            const mappedData: UnifiedTransaction[] = response.transactions.map((txn: AllTransactionsListDto) => ({
                id: txn.id,
                type: txn.paymentMode || 'Transaction',
                partyName: txn.partyName,
                refNo: txn.id, // Fallback refNo
                date: txn.date,
                amount: txn.amount,
                balance: txn.balance,
                status: 'Completed', 
            }));

            // Sort by date descending
            mappedData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

            setMasterTransactions(mappedData);
        } catch (err: any) {
            console.error('Error fetching transactions:', err);
            setError(err.message || 'Failed to fetch transactions');
        } finally {
            setLoading(false);
        }
    }, [selectedPeriod, dateRange, formatYYYYMMDD, parseDDMMYYYY]);

    // Trigger fetch when date logic changes
    React.useEffect(() => {
        fetchTransactions();
    }, [fetchTransactions]);

    // 2. Filter data locally by Type when masterTransactions or selectedTxnsType changes
    React.useEffect(() => {
        let filtered = [...masterTransactions];

        // Apply Type Filter (Client-side)
        if (selectedTxnsType !== 'All Transactions') {
            filtered = filtered.filter(txn => txn.type === selectedTxnsType);
        }

        setDisplayedTransactions(filtered);

        // Recalculate Summary based on FILTERED view
        const totalAmount = filtered.reduce((sum, txn) => sum + (txn.amount || 0), 0);
        const totalBalance = filtered.reduce((sum, txn) => sum + (txn.balance || 0), 0);

        setSummary({
            totalTransactions: filtered.length,
            totalAmount,
            totalBalance,
        });
    }, [selectedTxnsType, masterTransactions]);

    // Format currency
    const formatCurrency = (value: string | number | undefined) => {
        if (value === undefined || value === null) return '₹ 0.00';
        const numValue = typeof value === 'string' ? parseFloat(value) : value;
        return `₹ ${numValue.toFixed(2)}`;
    };

    // Export to PDF
    const handlePdfExport = async () => {
        if (displayedTransactions.length === 0) {
            showAlert({
              type: 'info',
              title: 'No Data',
              message: 'No transactions available to export',
            });
            return;
        }

        try {
            const transactionsHtml = displayedTransactions.map((txn, index) => `
                <tr>
                    <td style="padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
                    <td style="padding: 8px; border: 1px solid #ddd;">${txn.type}</td>
                    <td style="padding: 8px; border: 1px solid #ddd;">${txn.partyName || 'N/A'}</td>
                    <td style="padding: 8px; border: 1px solid #ddd;">${txn.refNo || 'N/A'}</td>
                    <td style="padding: 8px; border: 1px solid #ddd;">${txn.date ? new Date(txn.date).toLocaleDateString('en-GB') : 'N/A'}</td>
                    <td style="padding: 8px; border: 1px solid #ddd;">${formatCurrency(txn.amount)}</td>
                    <td style="padding: 8px; border: 1px solid #ddd;">${txn.balance !== undefined ? formatCurrency(txn.balance) : 'N/A'}</td>
                </tr>
            `).join('');

            const html = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>All Transactions Report</title>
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
                    <h1>All Transactions Report</h1>
                    <div class="header">
                        <p><strong>Period:</strong> ${selectedPeriod}</p>
                        <p><strong>Date Range:</strong> ${dateRange}</p>
                        <p><strong>Transaction Type:</strong> ${selectedTxnsType}</p>
                    </div>
                    <div class="summary">
                        <div class="summary-row">
                            <span><strong>Total Transactions:</strong></span>
                            <span>${summary.totalTransactions}</span>
                        </div>
                        <div class="summary-row">
                            <span><strong>Total Amount:</strong></span>
                            <span>${formatCurrency(summary.totalAmount)}</span>
                        </div>
                        <div class="summary-row">
                            <span><strong>Total Balance:</strong></span>
                            <span>${formatCurrency(summary.totalBalance)}</span>
                        </div>
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th>S.No</th>
                                <th>Type</th>
                                <th>Party Name</th>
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

            const { uri } = await Print.printToFileAsync({ html });
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(uri, {
                    mimeType: 'application/pdf',
                    dialogTitle: 'Share All Transactions Report PDF',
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

    // Export to Excel
    const handleXlsExport = async () => {
        if (displayedTransactions.length === 0) {
            showAlert({
              type: 'info',
              title: 'No Data',
              message: 'No transactions available to export',
            });
            return;
        }

        try {
            const worksheetData: (string | number)[][] = [
                ['All Transactions Report'],
                ['Period:', selectedPeriod],
                ['Date Range:', dateRange],
                ['Transaction Type:', selectedTxnsType],
                [],
                ['Summary'],
                ['Total Transactions', 'Total Amount', 'Total Balance'],
                [
                    summary.totalTransactions,
                    typeof summary.totalAmount === 'string' ? parseFloat(summary.totalAmount) : summary.totalAmount,
                    typeof summary.totalBalance === 'string' ? parseFloat(summary.totalBalance) : summary.totalBalance,
                ],
                [],
                ['Transactions'],
                ['S.No', 'Type', 'Party Name', 'Ref No', 'Date', 'Amount', 'Balance'],
            ];

            displayedTransactions.forEach((txn, index) => {
                worksheetData.push([
                    index + 1,
                    txn.type,
                    txn.partyName || 'N/A',
                    txn.refNo || 'N/A',
                    txn.date ? new Date(txn.date).toLocaleDateString('en-GB') : 'N/A',
                    typeof txn.amount === 'string' ? parseFloat(txn.amount) : txn.amount,
                    txn.balance !== undefined ? (typeof txn.balance === 'string' ? parseFloat(txn.balance) : txn.balance) : 0,
                ]);
            });

            const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'All Transactions');

            const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
            const fileName = `AllTransactionsReport_${timestamp}.xlsx`;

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
                    dialogTitle: 'Share All Transactions Report Excel',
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

    // Get transaction type icon (Fallback to document if unknown)
    const getTransactionIcon = (type: string) => {
        const normalizedType = type.toLowerCase();
        if (normalizedType.includes('sale') && !normalizedType.includes('return')) return 'receipt-outline';
        if (normalizedType.includes('purchase') && !normalizedType.includes('return')) return 'cart-outline';
        if (normalizedType.includes('expense')) return 'wallet-outline';
        if (normalizedType.includes('payment-in')) return 'arrow-down-circle-outline';
        if (normalizedType.includes('payment-out')) return 'arrow-up-circle-outline';
        if (normalizedType.includes('return')) return 'arrow-undo-outline';
        return 'document-outline';
    };

    // Get transaction type color
    const getTransactionColor = (type: string) => {
        const normalizedType = type.toLowerCase();
        if (normalizedType.includes('sale') || normalizedType.includes('payment-in')) return '#059669';
        if (normalizedType.includes('purchase') || normalizedType.includes('payment-out') || normalizedType.includes('expense')) return '#DC2626';
        return '#333';
    };

    const handlePeriodSelection = (period: string) => {
        handlePeriodSelect(period);
        setShowPeriodModal(false);
    };

    // Dynamically generate transaction type options from the master list
    const transactionTypes = React.useMemo(() => {
        const types = new Set(masterTransactions.map(txn => txn.type));
        return ['All Transactions', ...Array.from(types)];
    }, [masterTransactions]);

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
                <Text style={styles.headerTitle}>All Transactions Report</Text>
                <View style={styles.headerActions}>
                    <TouchableOpacity style={[styles.actionBtn, styles.pdfBtn]} onPress={handlePdfExport}>
                        <Text style={styles.actionBtnText}>Pdf</Text>
                    </TouchableOpacity>
                    {/* <TouchableOpacity style={[styles.actionBtn, styles.xlsBtn]} onPress={handleXlsExport}>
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

                {/* Transaction Type Filter */}
                <View style={styles.filtersSection}>
                    <Text style={styles.filtersTitle}>Transaction Type:</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeFilterScroll}>
                        {transactionTypes.map((type) => (
                            <TouchableOpacity
                                key={type}
                                style={[
                                    styles.typeFilterButton,
                                    selectedTxnsType === type && styles.typeFilterButtonActive,
                                ]}
                                onPress={() => setSelectedTxnsType(type)}
                            >
                                <Text
                                    style={[
                                        styles.typeFilterText,
                                        selectedTxnsType === type && styles.typeFilterTextActive,
                                    ]}
                                >
                                    {type}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                {/* Loading State */}
                {loading && (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#c6040a" />
                        <Text style={styles.loadingText}>Loading transactions...</Text>
                    </View>
                )}

                {/* Error State */}
                {error && (
                    <View style={styles.errorContainer}>
                        <Feather name="alert-circle" size={24} color="#DC2626" />
                        <Text style={styles.errorText}>{error}</Text>
                        <TouchableOpacity style={styles.retryButton} onPress={fetchTransactions}>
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
                                <Text style={styles.summaryLabel}>No of Txns</Text>
                                <Text style={styles.summaryValue}>{summary.totalTransactions}</Text>
                            </View>
                            <View style={styles.summaryCard}>
                                <Text style={styles.summaryLabel}>Total Amount</Text>
                                <Text style={styles.summaryValue}>{formatCurrency(summary.totalAmount)}</Text>
                            </View>
                            <View style={[styles.summaryCard, styles.rightCard]}>
                                <Text style={styles.summaryLabel}>Balance Due</Text>
                                <Text style={styles.balanceValue}>{formatCurrency(summary.totalBalance)}</Text>
                            </View>
                        </View>

                        {/* Transaction List */}
                        <View style={styles.transactionList}>
                            {displayedTransactions.length > 0 ? (
                                displayedTransactions.map((transaction, index) => (
                                    <TouchableOpacity
                                        key={transaction.id || index}
                                        style={styles.transactionCard}
                                        onPress={() => {
                                            // Optional: Handle navigation to detail based on type
                                            if (transaction.type === 'Sale') {
                                                router.push({
                                                    pathname: '/SaleTransactionDetail',
                                                    params: { transactionId: transaction.id },
                                                } as any);
                                            }
                                        }}
                                    >
                                        <View style={styles.transactionHeader}>
                                            <View style={styles.transactionLeft}>
                                                <View style={[
                                                    styles.typeIconContainer,
                                                    { backgroundColor: `${getTransactionColor(transaction.type)}15` }
                                                ]}>
                                                    <Ionicons
                                                        name={getTransactionIcon(transaction.type) as any}
                                                        size={20}
                                                        color={getTransactionColor(transaction.type)}
                                                    />
                                                </View>
                                                <View style={styles.transactionInfo}>
                                                    <Text style={styles.transactionType}>{transaction.type}</Text>
                                                    <Text style={styles.customerName}>{transaction.partyName}</Text>
                                                </View>
                                            </View>
                                            <View style={styles.transactionRight}>
                                                <Text style={styles.transactionId}>{transaction.refNo || 'N/A'}</Text>
                                                <Text style={styles.transactionDate}>
                                                    {transaction.date
                                                        ? new Date(transaction.date).toLocaleDateString('en-GB', {
                                                            day: '2-digit',
                                                            month: 'short',
                                                            year: '2-digit',
                                                        }).toUpperCase()
                                                        : 'N/A'}
                                                </Text>
                                            </View>
                                        </View>
                                        <View style={styles.divider} />
                                        <View style={styles.transactionFooter}>
                                            <View style={styles.amountSection}>
                                                <Text style={styles.amountLabel}>Amount</Text>
                                                <Text style={[
                                                    styles.amountValue,
                                                    { color: getTransactionColor(transaction.type) }
                                                ]}>
                                                    {/* Simple logic: if expense or payment-out, show negative, else positive */}
                                                    {transaction.type.toLowerCase().includes('expense') || transaction.type.toLowerCase().includes('out')
                                                        ? '-'
                                                        : '+'}
                                                    {formatCurrency(transaction.amount)}
                                                </Text>
                                            </View>
                                            {transaction.balance !== undefined && (
                                                <View style={styles.amountSection}>
                                                    <Text style={styles.amountLabel}>Balance</Text>
                                                    <Text style={styles.amountValue}>
                                                        {formatCurrency(transaction.balance)}
                                                    </Text>
                                                </View>
                                            )}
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

    /* Filters */
    filtersSection: {
        marginHorizontal: 16,
        marginBottom: 16,
    },
    filtersTitle: {
        fontSize: 12,
        color: "#9aa0a6",
        fontWeight: "500",
        marginBottom: 8,
    },
    typeFilterScroll: {
        flexDirection: 'row',
    },
    typeFilterButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 16,
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#e0e0e0",
        marginRight: 8,
    },
    typeFilterButtonActive: {
        backgroundColor: "#c6040a",
        borderColor: "#c6040a",
    },
    typeFilterText: {
        fontSize: 12,
        color: "#333",
        fontWeight: "500",
    },
    typeFilterTextActive: {
        color: "#fff",
        fontWeight: "600",
    },

    /* Loading State */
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
    transactionLeft: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },
    typeIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 8,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
    },
    transactionInfo: {
        flex: 1,
    },
    transactionType: {
        fontSize: 12,
        fontWeight: "600",
        color: "#9aa0a6",
        marginBottom: 2,
    },
    customerName: {
        fontSize: 14,
        fontWeight: "600",
        color: "#333",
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

});

export default AllTxnsReport;