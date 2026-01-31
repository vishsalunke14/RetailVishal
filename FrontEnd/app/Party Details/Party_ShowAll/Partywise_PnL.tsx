// src/app/Party Details/Party_ShowAll/Partywise_PnL.tsx
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Modal,
    StatusBar,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import * as XLSX from 'xlsx';
import {
    getPartyPnL,
    getCurrentYearPartyPnL,
    PartyPnLDTO
} from '../../../services/partyPnLService';
import { formatCurrency, formatDisplayDate, formatDateISO } from '../utils/formatters';
import { useDateRange } from '../hooks/useDateRange';
import { useLoading } from '../hooks/useLoading';
import { useModal } from '../hooks/useModal';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';
import { Header } from '../components/Header';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { DropdownModal } from '../components/DropdownModal';


// Export Functions - will be implemented in component to access state

// Main Component
const PartywisePnL: React.FC = () => {
    const [dateFilter, setDateFilter] = useState('This Month');
    const { startDate, endDate, setStartDate, setEndDate, setThisMonth, setThisYear, startDateISO, endDateISO, formattedStart, formattedEnd } = useDateRange();
    const { loading, withLoading } = useLoading();
    const { loading: isGeneratingPdf, withLoading: withPdfLoading } = useLoading();
    const { loading: isGeneratingExcel, withLoading: withExcelLoading } = useLoading();
    const { visible: showDatePicker, open: openDatePicker, close: closeDatePicker } = useModal();
    const { visible: showFilterModal, open: openFilterModal, close: closeFilterModal } = useModal();
    const { visible: showStartDatePicker, open: openStartDatePicker, close: closeStartDatePicker } = useModal();
    const { visible: showEndDatePicker, open: openEndDatePicker, close: closeEndDatePicker } = useModal();
    const [reportData, setReportData] = useState<PartyPnLDTO[]>([]);
    const [error, setError] = useState<string | null>(null);
    const { showAlert } = useAppAlert();

    // Initialize dates on mount
    useEffect(() => {
        setThisMonth();
    }, [setThisMonth]);

    // Calculate totals
    const totalTransactions = reportData.reduce((sum, item) => {
        // Count total sales + total purchases as transactions
        const sales = typeof item.totalSales === 'string' ? parseFloat(item.totalSales) : item.totalSales;
        const purchases = typeof item.totalPurchases === 'string' ? parseFloat(item.totalPurchases) : item.totalPurchases;
        // Assuming each non-zero value represents at least one transaction
        return sum + (sales > 0 ? 1 : 0) + (purchases > 0 ? 1 : 0);
    }, 0);

    const totalProfitLoss = reportData.reduce((sum, item) => {
        const sales = typeof item.totalSales === 'string' ? parseFloat(item.totalSales) : item.totalSales;
        const purchases = typeof item.totalPurchases === 'string' ? parseFloat(item.totalPurchases) : item.totalPurchases;
        const profitLoss = sales - purchases;
        return sum + (isNaN(profitLoss) ? 0 : profitLoss);
    }, 0);

    // Fetch data
    const fetchReportData = async () => {
        if (!startDateISO || !endDateISO) {
            return;
        }

        await withLoading(async () => {
            setError(null);
            try {
                let data: PartyPnLDTO[];

                if (dateFilter === 'Current Year') {
                    data = await getCurrentYearPartyPnL();
                } else {
                    data = await getPartyPnL({ startDate: startDateISO, endDate: endDateISO });
                }

                setReportData(data);
            } catch (err: any) {
                const errorMessage = err?.response?.data?.message || err?.message || 'Failed to fetch data';
                setError(errorMessage);
                console.error('Error fetching report data:', err);
                showAlert({
                    type: 'error',
                    title: 'Error',
                    message: errorMessage,
                });
            }
        });
    };

    // Load data when filters or dates change
    useEffect(() => {
        if (startDateISO && endDateISO) {
            fetchReportData();
        }
    }, [dateFilter, startDateISO, endDateISO]);

    const handleDateFilterChange = (filter: string) => {
        setDateFilter(filter);
        closeDatePicker();

        if (filter === 'This Month') {
            setThisMonth();
        } else if (filter === 'Current Year') {
            setThisYear();
        }
        // For 'Custom', dates will be set by date pickers
    };

    const handleStartDateSelect = (selectedDate: Date) => {
        setStartDate(selectedDate);
        closeStartDatePicker();
        if (dateFilter !== 'Custom') {
            setDateFilter('Custom');
        }
    };

    const handleEndDateSelect = (selectedDate: Date) => {
        setEndDate(selectedDate);
        closeEndDatePicker();
        if (dateFilter !== 'Custom') {
            setDateFilter('Custom');
        }
    };

    // Generate date options for simple date picker (last 30 days)
    const generateDateOptions = (isEndDate: boolean = false): Date[] => {
        const dates: Date[] = [];
        const today = new Date();

        for (let i = 0; i < 30; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            dates.push(date);
        }

        return dates;
    };

    // Export to PDF
    const exportToPDF = async () => {
        if (reportData.length === 0) {
            showAlert({
                type: 'info',
                title: 'No Data',
                message: 'No data available to export',
            });
            return;
        }

        await withPdfLoading(async () => {
            try {

            const tableRows = reportData.map((party) => {
                const sales = typeof party.totalSales === 'string' ? parseFloat(party.totalSales) : party.totalSales;
                const purchases = typeof party.totalPurchases === 'string' ? parseFloat(party.totalPurchases) : party.totalPurchases;
                const profitLoss = sales - purchases;
                const transactions = (sales > 0 ? 1 : 0) + (purchases > 0 ? 1 : 0);
                const profitLossColor = profitLoss >= 0 ? '#16A34A' : '#DC2626';
                const profitLossText = profitLoss >= 0 ? 'Profit' : 'Loss';

                return `
                    <tr>
                        <td style="padding: 8px; border-bottom: 1px solid #e0e0e0; text-decoration: underline;">${party.supplierName || 'N/A'}</td>
                        <td style="padding: 8px; border-bottom: 1px solid #e0e0e0; text-align: center; text-decoration: underline;">${transactions}</td>
                        <td style="padding: 8px; border-bottom: 1px solid #e0e0e0; text-align: right; text-decoration: underline; color: ${profitLossColor};">${formatCurrency(profitLoss)}</td>
                    </tr>
                `;
            }).join('');

            const periodText = dateFilter === 'Current Year' 
                ? 'Current Year' 
                : `${formatDisplayDate(startDate.toISOString())} to ${formatDisplayDate(endDate.toISOString())}`;

            const html = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>Partywise P&L Report</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 20px; }
                        h1 { color: #c6040a; margin-bottom: 20px; }
                        .header-info { margin-bottom: 20px; }
                        .summary { background: #f5f5f5; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
                        .summary-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
                        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                        th { background-color: #f8f9fa; font-weight: 600; color: #333; padding: 10px; text-align: left; border-bottom: 2px solid #e0e0e0; }
                        td { padding: 8px; }
                        .footer { margin-top: 30px; text-align: center; color: #666; font-size: 12px; }
                    </style>
                </head>
                <body>
                    <h1>Partywise P&L Report</h1>
                    <div class="header-info">
                        <p><strong>Period:</strong> ${dateFilter}</p>
                        <p><strong>Date Range:</strong> ${periodText}</p>
                    </div>
                    <div class="summary">
                        <div class="summary-row">
                            <span><strong>Total Transactions:</strong></span>
                            <span>${totalTransactions}</span>
                        </div>
                        <div class="summary-row">
                            <span><strong>Total Profit & Loss:</strong></span>
                            <span style="color: ${totalProfitLoss >= 0 ? '#16A34A' : '#DC2626'};">
                                ${formatCurrency(totalProfitLoss)}
                            </span>
                        </div>
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th style="text-align: left;">Party Name</th>
                                <th style="text-align: center;">Transactions</th>
                                <th style="text-align: right;">P&L</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tableRows}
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
                    dialogTitle: 'Share Partywise P&L Report PDF',
                });
            } else {
                showAlert({
                    type: 'success',
                    title: 'Success',
                    message: `PDF saved at: ${uri}`,
                });
            }
            } catch (error: any) {
                console.error('Error generating PDF:', error);
                showAlert({
                    type: 'error',
                    title: 'Error',
                    message: 'Failed to generate PDF. Please try again.',
                });
            }
        });
    };

    // Export to Excel
    const exportToXLS = async () => {
        if (reportData.length === 0) {
            showAlert({
                type: 'info',
                title: 'No Data',
                message: 'No data available to export',
            });
            return;
        }

        await withExcelLoading(async () => {
            try {
                const periodText = dateFilter === 'Current Year' 
                    ? 'Current Year' 
                    : `${formatDisplayDate(startDate.toISOString())} to ${formatDisplayDate(endDate.toISOString())}`;

            // Prepare worksheet data
            const worksheetData: (string | number)[][] = [
                // Header row
                ['Partywise P&L Report'],
                ['Period:', dateFilter],
                ['Date Range:', periodText],
                [],
                ['Summary'],
                ['Total Transactions', 'Total Profit & Loss'],
                [
                    totalTransactions,
                    typeof totalProfitLoss === 'string' ? parseFloat(totalProfitLoss) : totalProfitLoss,
                ],
                [],
                ['Party Details'],
                ['Party Name', 'Phone', 'Total Sales', 'Total Purchases', 'Transactions', 'Profit/Loss'],
            ];

            // Add party rows
            reportData.forEach((party) => {
                const sales = typeof party.totalSales === 'string' ? parseFloat(party.totalSales) : party.totalSales;
                const purchases = typeof party.totalPurchases === 'string' ? parseFloat(party.totalPurchases) : party.totalPurchases;
                const profitLoss = sales - purchases;
                const transactions = (sales > 0 ? 1 : 0) + (purchases > 0 ? 1 : 0);

                worksheetData.push([
                    party.supplierName || 'N/A',
                    party.phone || 'N/A',
                    sales || 0,
                    purchases || 0,
                    transactions,
                    profitLoss || 0,
                ]);
            });

            // Create workbook and worksheet
            const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Partywise P&L');

            // Generate Excel file
            const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
            const fileName = `Partywise_PnL_${timestamp}.xlsx`;

            const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

            await FileSystem.writeAsStringAsync(fileUri, base64, {
                encoding: 'base64' as any,
            });

            // Share the file
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(fileUri, {
                    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    dialogTitle: 'Share Partywise P&L Report Excel',
                    UTI: 'com.microsoft.excel.xlsx',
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
        });
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <StatusBar backgroundColor="#fff" barStyle="dark-content" />
            
            <Header
                title="Partywise P&L"
                rightComponent={
                    <View style={styles.headerActions}>
                    <TouchableOpacity
                        onPress={exportToPDF}
                        style={[styles.actionBtn, styles.pdfBtn]}
                        disabled={isGeneratingPdf || isGeneratingExcel}
                    >
                        {isGeneratingPdf ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <Text style={styles.actionBtnText}>Pdf</Text>
                        )}
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={exportToXLS}
                        style={[styles.actionBtn, styles.xlsBtn]}
                        disabled={isGeneratingPdf || isGeneratingExcel}
                    >
                        {isGeneratingExcel ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <Text style={styles.actionBtnText}>Xls</Text>
                        )}
                    </TouchableOpacity>
                    </View>
                }
            />

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                {/* Filters Section */}
                <View style={styles.filtersSection}>
                    {/* Date Filter Dropdown */}
                    <View style={styles.filterRow}>
                        <View style={styles.dropdownContainer}>
                            <Text style={styles.dropdownLabel}>Period</Text>
                            <TouchableOpacity
                                onPress={openDatePicker}
                                style={styles.dropdown}
                            >
                                <Text style={styles.dropdownText}>{dateFilter}</Text>
                                <Ionicons name="chevron-down" size={16} color="#c6040a" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Date Range Inputs */}
                    <View style={styles.filterRow}>
                        <View style={styles.dropdownContainer}>
                            <Text style={styles.dropdownLabel}>Start Date</Text>
                            <TouchableOpacity
                                style={styles.dateField}
                                onPress={openStartDatePicker}
                            >
                                <Text style={styles.dateText}>
                                    {startDate ? formatDisplayDate(startDate.toISOString()) : 'Select Date'}
                                </Text>
                                <Ionicons name="calendar-outline" size={18} color="#666" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.dropdownContainer}>
                            <Text style={styles.dropdownLabel}>End Date</Text>
                            <TouchableOpacity
                                style={styles.dateField}
                                onPress={openEndDatePicker}
                            >
                                <Text style={styles.dateText}>
                                    {endDate ? formatDisplayDate(endDate.toISOString()) : 'Select Date'}
                                </Text>
                                <Ionicons name="calendar-outline" size={18} color="#666" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Add Filters Button */}
                    <View style={styles.filterRow}>
                        <TouchableOpacity
                            onPress={openFilterModal}
                            style={styles.addFiltersButton}
                        >
                            <Ionicons name="filter-outline" size={18} color="#c6040a" />
                            <Text style={styles.addFiltersText}>Add Filters</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Summary Cards */}
                <View style={styles.summaryContainer}>
                    <View style={styles.summaryCard}>
                        <Text style={styles.summaryLabel}>Total Transactions</Text>
                        <Text style={styles.summaryValue}>{totalTransactions}</Text>
                    </View>
                    <View style={[styles.summaryCard, styles.summaryCardBorder]}>
                        <Text style={styles.summaryLabel}>Profit & Loss</Text>
                        <Text style={[
                            styles.summaryValue,
                            totalProfitLoss >= 0 ? styles.summaryValueGreen : styles.summaryValueRed
                        ]}>
                            {formatCurrency(totalProfitLoss)}
                        </Text>
                    </View>
                </View>

                {/* Transactions List */}
                <View style={styles.tableContainer}>
                    {loading ? (
                        <LoadingState message="Loading data..." />
                    ) : error ? (
                        <View style={styles.errorContainer}>
                            <Text style={styles.errorText}>{error}</Text>
                            <TouchableOpacity
                                onPress={fetchReportData}
                                style={styles.retryButton}
                            >
                                <Text style={styles.retryButtonText}>Retry</Text>
                            </TouchableOpacity>
                        </View>
                    ) : reportData.length === 0 ? (
                        <EmptyState icon="folder-open-outline" title="No data found" />
                    ) : (
                        <>
                            {/* Table Header */}
                            <View style={styles.tableHeader}>
                                <Text style={[styles.tableHeaderText, { flex: 2, textAlign: 'left' }]}>
                                    Party Name
                                </Text>
                                <Text style={[styles.tableHeaderText, { flex: 1, textAlign: 'center' }]}>
                                    Transactions
                                </Text>
                                <Text style={[styles.tableHeaderText, { flex: 1, textAlign: 'right' }]}>
                                    P&L
                                </Text>
                            </View>

                            {/* Table Rows */}
                            {reportData.map((party) => {
                                const sales = typeof party.totalSales === 'string' ? parseFloat(party.totalSales) : party.totalSales;
                                const purchases = typeof party.totalPurchases === 'string' ? parseFloat(party.totalPurchases) : party.totalPurchases;
                                const profitLoss = sales - purchases;
                                const transactions = (sales > 0 ? 1 : 0) + (purchases > 0 ? 1 : 0);
                                const profitLossColor = profitLoss >= 0 ? '#16A34A' : '#DC2626';

                                return (
                                    <View key={party.supplierId} style={styles.tableRow}>
                                        <View style={{ flex: 2 }}>
                                            <Text style={[styles.tableCell, { textAlign: 'left', textDecorationLine: 'underline' }]}>
                                                {party.supplierName}
                                            </Text>
                                            {party.phone && (
                                                <Text style={styles.partyPhone}>{party.phone}</Text>
                                            )}
                                        </View>
                                        <Text style={[styles.tableCell, { flex: 1, textAlign: 'center', textDecorationLine: 'underline' }]}>
                                            {transactions}
                                        </Text>
                                        <Text style={[styles.tableCell, { flex: 1, textAlign: 'right', color: profitLossColor, textDecorationLine: 'underline' }]}>
                                            {formatCurrency(profitLoss)}
                                        </Text>
                                    </View>
                                );
                            })}
                        </>
                    )}
                </View>

                {/* Extra spacing for bottom */}
                <View style={styles.bottomSpacing} />
            </ScrollView>

            {/* Date Filter Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={showDatePicker}
                onRequestClose={closeDatePicker}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={closeDatePicker}
                >
                    <View style={styles.dropdownModal}>
                        <TouchableOpacity
                            onPress={() => handleDateFilterChange('This Month')}
                            style={styles.dropdownOption}
                        >
                            <Text style={styles.dropdownOptionText}>This Month</Text>
                            {dateFilter === 'This Month' && (
                                <Ionicons name="checkmark" size={16} color="#c6040a" />
                            )}
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => handleDateFilterChange('Current Year')}
                            style={styles.dropdownOption}
                        >
                            <Text style={styles.dropdownOptionText}>Current Year</Text>
                            {dateFilter === 'Current Year' && (
                                <Ionicons name="checkmark" size={16} color="#c6040a" />
                            )}
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => {
                                setDateFilter('Custom');
                                closeDatePicker();
                            }}
                            style={styles.dropdownOption}
                        >
                            <Text style={styles.dropdownOptionText}>Custom Range</Text>
                            {dateFilter === 'Custom' && (
                                <Ionicons name="checkmark" size={16} color="#c6040a" />
                            )}
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Start Date Picker Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={showStartDatePicker}
                onRequestClose={closeStartDatePicker}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={closeStartDatePicker}
                >
                    <View style={styles.datePickerModal}>
                        <View style={styles.datePickerHeader}>
                            <Text style={styles.datePickerTitle}>Select Start Date</Text>
                            <TouchableOpacity onPress={closeStartDatePicker}>
                                <Ionicons name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.datePickerScroll}>
                            {generateDateOptions().map((date, index) => (
                                <TouchableOpacity
                                    key={index}
                                    onPress={() => handleStartDateSelect(date)}
                                    style={styles.dateOption}
                                >
                                    <Text style={styles.dateOptionText}>{formatDisplayDate(date.toISOString())}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* End Date Picker Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={showEndDatePicker}
                onRequestClose={closeEndDatePicker}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={closeEndDatePicker}
                >
                    <View style={styles.datePickerModal}>
                        <View style={styles.datePickerHeader}>
                            <Text style={styles.datePickerTitle}>Select End Date</Text>
                            <TouchableOpacity onPress={closeEndDatePicker}>
                                <Ionicons name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.datePickerScroll}>
                            {generateDateOptions(true).map((date, index) => (
                                <TouchableOpacity
                                    key={index}
                                    onPress={() => handleEndDateSelect(date)}
                                    style={styles.dateOption}
                                >
                                    <Text style={styles.dateOptionText}>{formatDisplayDate(date.toISOString())}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Filter Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={showFilterModal}
                onRequestClose={closeFilterModal}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={closeFilterModal}
                >
                    <View style={styles.filterModalContent}>
                        <View style={styles.filterModalHeader}>
                            <Text style={styles.filterModalTitle}>Advanced Filters</Text>
                            <TouchableOpacity
                                onPress={closeFilterModal}
                                style={styles.filterModalClose}
                            >
                                <Ionicons name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.filterModalDescription}>
                            Additional filter options can be added here
                        </Text>
                        <TouchableOpacity
                            onPress={closeFilterModal}
                            style={styles.applyFiltersButton}
                        >
                            <Text style={styles.applyFiltersText}>Apply Filters</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    headerActions: {
        flexDirection: 'row',
        gap: 8,
    },
    actionBtn: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        minWidth: 40,
        alignItems: 'center',
    },
    pdfBtn: {
        backgroundColor: '#DC2626',
    },
    xlsBtn: {
        backgroundColor: '#16A34A',
    },
    actionBtnText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
        textTransform: 'uppercase',
    },
    scrollView: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    filtersSection: {
        backgroundColor: '#fff',
        margin: 16,
        borderRadius: 8,
        padding: 16,
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    filterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    dropdownContainer: {
        flex: 1,
        marginHorizontal: 4,
    },
    dropdownLabel: {
        fontSize: 12,
        color: '#9aa0a6',
        marginBottom: 4,
        fontWeight: '500',
    },
    dropdown: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: '#fff',
        height: 40,
    },
    dropdownText: {
        fontSize: 12,
        color: '#333',
        flex: 1,
        fontWeight: '500',
        marginRight: 8,
    },
    dateField: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: '#fff',
        height: 40,
    },
    dateText: {
        fontSize: 12,
        color: '#333',
        fontWeight: '500',
    },
    addFiltersButton: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#c6040a',
        borderRadius: 8,
        padding: 10,
        gap: 8,
        alignSelf: 'flex-start',
    },
    addFiltersText: {
        color: '#c6040a',
        fontSize: 14,
        fontWeight: '600',
    },
    summaryContainer: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginBottom: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    summaryCard: {
        flex: 1,
        padding: 16,
        alignItems: 'center',
    },
    summaryCardBorder: {
        borderLeftWidth: 1,
        borderLeftColor: '#e0e0e0',
    },
    summaryLabel: {
        fontSize: 12,
        color: '#666',
        marginBottom: 4,
    },
    summaryValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
    },
    summaryValueGreen: {
        color: '#16A34A',
    },
    summaryValueRed: {
        color: '#DC2626',
    },
    tableContainer: {
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginBottom: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        overflow: 'hidden',
    },
    errorContainer: {
        padding: 32,
        alignItems: 'center',
    },
    errorText: {
        color: '#DC2626',
        fontSize: 14,
        marginBottom: 16,
        textAlign: 'center',
    },
    retryButton: {
        backgroundColor: '#DC2626',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
    },
    retryButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    tableHeader: {
        flexDirection: 'row',
        paddingVertical: 12,
        paddingHorizontal: 16,
        backgroundColor: '#f8f9fa',
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    tableHeaderText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        textDecorationLine: 'underline',
    },
    tableRow: {
        flexDirection: 'row',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        alignItems: 'center',
    },
    tableCell: {
        fontSize: 14,
        color: '#333',
    },
    partyPhone: {
        fontSize: 12,
        color: '#666',
        marginTop: 4,
    },
    bottomSpacing: {
        height: 20,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    dropdownModal: {
        backgroundColor: '#fff',
        borderRadius: 8,
        minWidth: 200,
        maxWidth: 300,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    dropdownOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    dropdownOptionText: {
        fontSize: 14,
        color: '#333',
    },
    datePickerModal: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '60%',
    },
    datePickerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    datePickerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#111827',
    },
    datePickerScroll: {
        maxHeight: 300,
    },
    dateOption: {
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    dateOptionText: {
        fontSize: 16,
        color: '#111827',
    },
    filterModalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 24,
    },
    filterModalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    filterModalTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: '#111827',
    },
    filterModalClose: {
        padding: 4,
    },
    filterModalDescription: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 24,
    },
    applyFiltersButton: {
        backgroundColor: '#c6040a',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
    },
    applyFiltersText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});

export default PartywisePnL;