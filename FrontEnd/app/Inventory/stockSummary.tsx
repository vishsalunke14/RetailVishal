import React, { useState, useMemo, useEffect } from 'react';
import { router } from 'expo-router';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../(tabs)/index';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    RefreshControl,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from 'react-native-elements';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import FiltersModal from './Models/filters';
import inventoryService from '../../services/inventoryService';
import { getUserData } from '../../utils/auth';
import LoadingSpinner from '../../components/App_Components/LoadingSpinner';
import { useAppAlert } from '../../components/App_Components/AppAlertProvider';

type StockSummaryScreenNavigationProp = NativeStackNavigationProp<any>;
type FilterType = 'category' | 'stock' | 'status' | null;

interface InventoryItem {
    id: string;
    itemId: number;
    itemName: string;
    itemCode?: string;
    currentStock: number;
    openingStock: number;
    minStockQuantity?: number;
    itemLocation?: string;
    category?: string;
    purchasePrice: number;
    salePrice: number;
}

const StockSummaryScreen = () => {
    const [showStockAsOnDate, setShowStockAsOnDate] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [selectedStock, setSelectedStock] = useState('All');
    const [selectedStatus, setSelectedStatus] = useState('All');
    const [isFilterModalVisible, setFilterModalVisible] = useState(false);
    const [activeFilterType, setActiveFilterType] = useState<FilterType>(null);
    const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [allCategories, setAllCategories] = useState<string[]>([]);
    const { showAlert } = useAppAlert();

    useEffect(() => {
        loadInventoryData();
        loadCategories();
    }, []);

    const loadCategories = async () => {
        try {
            const categoryData = await inventoryService.getCategories();
            // Extract category names
            const categoryNames = categoryData.map((cat: any) => cat.name || cat);
            setAllCategories(categoryNames);
        } catch (error: any) {
            console.error('Error loading categories:', error);
            // On error, fall back to categories from inventory items
        }
    };

    const loadInventoryData = async () => {
        try {
            setLoading(true);
            const userData = await getUserData();
            if (!userData || !userData.id) {
                showAlert({
                    type: 'error',
                    title: 'Error',
                    message: 'User not authenticated. Please login again.',
                });
                setLoading(false);
                return;
            }

            const inventoryData = await inventoryService.getInventoryByUser();
            
            // Transform API data to display format
            const transformedItems: InventoryItem[] = inventoryData.map((item: any) => ({
                id: item.id?.toString() || item.itemId?.toString() || '',
                itemId: item.itemId,
                itemName: item.itemName || '',
                itemCode: item.itemCode,
                currentStock: item.currentStock || 0,
                openingStock: item.openingStock || 0,
                minStockQuantity: item.minStockQuantity,
                itemLocation: item.itemLocation,
                category: item.category || 'Uncategorized',
                purchasePrice: item.purchasePrice || 0,
                salePrice: item.salePrice || 0,
            }));

            setInventoryItems(transformedItems);
        } catch (error: any) {
            console.error('Error loading inventory:', error);
            showAlert({
                type: 'error',
                title: 'Error',
                message: 'Failed to load inventory data. Please try again.',
            });
        } finally {
            setLoading(false);
        }
    };

    // Calculate summary data from inventory items
    const summaryData = useMemo(() => {
        const totalItems = inventoryItems.length;
        const lowStockItems = inventoryItems.filter(item => 
            item.minStockQuantity != null && item.currentStock <= item.minStockQuantity
        ).length;
        
        const totalStockValue = inventoryItems.reduce((sum, item) => {
            // Calculate stock value: currentStock * purchasePrice
            const stockValue = (item.currentStock || 0) * (item.purchasePrice || 0);
            return sum + stockValue;
        }, 0);

        return {
            totalItems,
            lowStockItems,
            stockValue: `₹ ${totalStockValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        };
    }, [inventoryItems]);

    // Get unique categories - prioritize allCategories (from database), fallback to inventory categories
    const categories = useMemo(() => {
        if (allCategories.length > 0) {
            // Use categories from database
            return ['All', ...allCategories];
        }
        // Fallback to categories from inventory items if database categories not loaded yet
        const uniqueCategories = ['All', ...new Set(inventoryItems.map(item => item.category || 'Uncategorized'))];
        return uniqueCategories;
    }, [allCategories, inventoryItems]);

    const stockOptions = ['All', 'Low', 'In Stock'];
    const statusOptions = ['All', 'Available', 'Out of Stock'];

    const openFilterModal = (type: FilterType) => {
        setActiveFilterType(type);
        setFilterModalVisible(true);
    };

    // Format stock value for display
    const formatStockValue = (stockQty: number, purchasePrice: number) => {
        const value = stockQty * purchasePrice;
        return `₹ ${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    // Generate PDF from filtered items
    const generatePDF = async () => {
        try {
            const currentDate = new Date().toLocaleDateString('en-IN');
            const currentTime = new Date().toLocaleTimeString('en-IN');

            // Create HTML content for PDF
            const htmlContent = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <style>
                        body {
                            font-family: Arial, sans-serif;
                            padding: 20px;
                            color: #333;
                        }
                        .header {
                            text-align: center;
                            margin-bottom: 30px;
                            border-bottom: 2px solid #c6040a;
                            padding-bottom: 15px;
                        }
                        .header h1 {
                            margin: 0;
                            color: #c6040a;
                            font-size: 24px;
                        }
                        .header p {
                            margin: 5px 0;
                            color: #666;
                            font-size: 12px;
                        }
                        .summary {
                            display: flex;
                            justify-content: space-around;
                            margin: 20px 0;
                            padding: 15px;
                            background-color: #f5f5f5;
                            border-radius: 8px;
                        }
                        .summary-item {
                            text-align: center;
                        }
                        .summary-label {
                            font-size: 12px;
                            color: #666;
                            margin-bottom: 5px;
                        }
                        .summary-value {
                            font-size: 16px;
                            font-weight: bold;
                            color: #1a1a1a;
                        }
                        .filters {
                            margin: 15px 0;
                            padding: 10px;
                            background-color: #eaf4ff;
                            border-radius: 5px;
                            font-size: 12px;
                        }
                        .filters strong {
                            color: #2576E0;
                        }
                        table {
                            width: 100%;
                            border-collapse: collapse;
                            margin-top: 20px;
                        }
                        thead {
                            background-color: #c6040a;
                            color: white;
                        }
                        th, td {
                            padding: 10px;
                            text-align: left;
                            border: 1px solid #ddd;
                            font-size: 11px;
                        }
                        th {
                            font-weight: bold;
                        }
                        tbody tr:nth-child(even) {
                            background-color: #f9f9f9;
                        }
                        .zero-stock {
                            color: #d32f2f;
                            font-weight: bold;
                        }
                        .footer {
                            margin-top: 30px;
                            padding-top: 15px;
                            border-top: 1px solid #ddd;
                            text-align: center;
                            font-size: 10px;
                            color: #666;
                        }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h1>Stock Summary Report</h1>
                        <p>Generated on: ${currentDate} at ${currentTime}</p>
                    </div>
                    <div class="summary">
                        <div class="summary-item">
                            <div class="summary-label">No. of Items</div>
                            <div class="summary-value">${summaryData.totalItems}</div>
                        </div>
                        <div class="summary-item">
                            <div class="summary-label">Low Stock Items</div>
                            <div class="summary-value" style="color: #d32f2f;">${summaryData.lowStockItems}</div>
                        </div>
                        <div class="summary-item">
                            <div class="summary-label">Total Stock Value</div>
                            <div class="summary-value">${summaryData.stockValue}</div>
                        </div>
                    </div>
                    <div class="filters">
                        <strong>Filters Applied:</strong><br>
                        Category: ${selectedCategory} | Stock: ${selectedStock} | Status: ${selectedStatus}
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th>Item Name</th>
                                <th>Item Code</th>
                                <th>Category</th>
                                <th>Stock Qty</th>
                                <th>Purchase Price</th>
                                <th>Sale Price</th>
                                <th>Stock Value</th>
                                <th>Location</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filteredItems.map((item) => `
                                <tr>
                                    <td>${item.itemName || 'N/A'}</td>
                                    <td>${item.itemCode || 'N/A'}</td>
                                    <td>${item.category || 'Uncategorized'}</td>
                                    <td class="${item.currentStock === 0 ? 'zero-stock' : ''}">${item.currentStock}</td>
                                    <td>₹ ${(item.purchasePrice || 0).toFixed(2)}</td>
                                    <td>₹ ${(item.salePrice || 0).toFixed(2)}</td>
                                    <td>${formatStockValue(item.currentStock, item.purchasePrice)}</td>
                                    <td>${item.itemLocation || 'N/A'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                    <div class="footer">
                        <p>This report contains ${filteredItems.length} item(s) based on applied filters.</p>
                    </div>
                </body>
                </html>
            `;

            // Generate PDF
            const { uri } = await Print.printToFileAsync({ html: htmlContent });
            
            // Share the PDF
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(uri, {
                    mimeType: 'application/pdf',
                    dialogTitle: 'Share Stock Summary PDF',
                });
            } else {
                showAlert({
                    type: 'success',
                    title: 'Success',
                    message: `PDF generated successfully at: ${uri}`,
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
    };

    // Generate XLS from filtered items
    const generateXLS = async () => {
        try {
            // Prepare worksheet data
            const worksheetData = [
                // Header row
                ['Item Name', 'Item Code', 'Category', 'Stock Qty', 'Purchase Price', 'Sale Price', 'Stock Value', 'Location'],
                // Data rows
                ...filteredItems.map((item) => [
                    item.itemName || 'N/A',
                    item.itemCode || 'N/A',
                    item.category || 'Uncategorized',
                    item.currentStock,
                    item.purchasePrice || 0,
                    item.salePrice || 0,
                    (item.currentStock * (item.purchasePrice || 0)).toFixed(2),
                    item.itemLocation || 'N/A',
                ]),
                // Summary row
                [],
                ['Summary'],
                ['Total Items', summaryData.totalItems],
                ['Low Stock Items', summaryData.lowStockItems],
                ['Total Stock Value', summaryData.stockValue],
                [],
                ['Filters Applied'],
                ['Category', selectedCategory],
                ['Stock', selectedStock],
                ['Status', selectedStatus],
            ];

            // Create workbook and worksheet
            const workbook = XLSX.utils.book_new();
            const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

            // Set column widths
            worksheet['!cols'] = [
                { wch: 20 }, // Item Name
                { wch: 12 }, // Item Code
                { wch: 15 }, // Category
                { wch: 10 }, // Stock Qty
                { wch: 14 }, // Purchase Price
                { wch: 12 }, // Sale Price
                { wch: 12 }, // Stock Value
                { wch: 15 }, // Location
            ];

            // Add worksheet to workbook
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Stock Summary');

            // Generate file using base64 encoding for binary files
            const currentDate = new Date().toISOString().split('T')[0];
            const fileName = `StockSummary_${currentDate}.xlsx`;
            
            // Write file - XLSX returns base64 string
            const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
            
            // Get appropriate directory path
            // Try using FileSystem constants, fallback to platform-specific paths
            let fileUri: string;
            
            // Create file path - use documentDirectory if available, otherwise construct manually
            try {
                // Try to get a writable directory
                const dir = (FileSystem as any).documentDirectory || 
                           (FileSystem as any).cacheDirectory || 
                           (Platform.OS === 'ios' ? '/var/mobile/Containers/Data/Application/' : '/storage/emulated/0/Download/');
                fileUri = `${dir}${fileName}`;
                
                // Write base64 string - FileSystem should handle it
                await FileSystem.writeAsStringAsync(fileUri, base64);
            } catch (writeError: any) {
                // Alternative: Use a temporary file approach
                // For sharing, we can create the file in a location accessible to Sharing API
                const tempFileName = `temp_${Date.now()}_${fileName}`;
                fileUri = (Platform.OS === 'android' 
                    ? '/storage/emulated/0/Download/'
                    : '/tmp/') + tempFileName;
                
                try {
                    await FileSystem.writeAsStringAsync(fileUri, base64);
                } catch (finalError: any) {
                    showAlert({
                        type: 'error',
                        title: 'Error',
                        message: 'Unable to create Excel file. Please check storage permissions.',
                    });
                    console.error('File creation error:', finalError);
                    return;
                }
            }

            // Share the file
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(fileUri, {
                    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    dialogTitle: 'Share Stock Summary Excel',
                });
            } else {
                showAlert({
                    type: 'success',
                    title: 'Success',
                    message: `Excel file generated successfully at: ${fileUri}`,
                });
            }
        } catch (error: any) {
            console.error('Error generating XLS:', error);
            showAlert({
                type: 'error',
                title: 'Error',
                message: 'Failed to generate Excel file. Please try again.',
            });
        }
    };

    const filteredItems = useMemo(() => inventoryItems.filter((item) => {
        const matchesCategory =
            selectedCategory === 'All' || (item.category || 'Uncategorized') === selectedCategory;

        const matchesStock =
            selectedStock === 'All' ||
            (selectedStock === 'Low' && item.minStockQuantity != null && item.currentStock > 0 && item.currentStock <= item.minStockQuantity) ||
            (selectedStock === 'In Stock' && item.currentStock > (item.minStockQuantity || 0));

        const matchesStatus =
            selectedStatus === 'All' ||
            (selectedStatus === 'Available' && item.currentStock > 0) ||
            (selectedStatus === 'Out of Stock' && item.currentStock === 0);

        return matchesCategory && matchesStock && matchesStatus;
    }), [inventoryItems, selectedCategory, selectedStock, selectedStatus]);

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
                <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                    <LoadingSpinner size={100} />
                    <Text style={{ marginTop: 12, color: '#666', fontSize: 14 }}>Loading inventory data...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={["left", "right", "bottom"]}>
            {/* Header */}
            <SafeAreaView edges={["top"]} style={styles.headerContainer}>
                <View style={styles.header}>
                        <TouchableOpacity onPress={() => router.back()}>
                        <Icon name="arrow-back" size={24} color="#1a1a1a" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Stock Summary</Text>
                    <View style={styles.headerIcons}>
                        {/* <TouchableOpacity onPress={loadInventoryData}>
                            <Icon name="refresh" size={24} color="#1a1a1a" />
                        </TouchableOpacity> */}
                        <TouchableOpacity 
                            style={styles.exportIcon} 
                            onPress={generatePDF}
                            disabled={filteredItems.length === 0}
                        >
                            <Text style={styles.pdf}>Pdf</Text>
                        </TouchableOpacity>
                        {/* <TouchableOpacity 
                            style={styles.exportIcon} 
                            onPress={generateXLS}
                            disabled={filteredItems.length === 0}
                        >
                            <Text style={styles.xls}>xls</Text>
                        </TouchableOpacity> */}
                    </View>
                </View>
            </SafeAreaView>

            <ScrollView 
                contentContainerStyle={styles.scrollViewContent}
                refreshControl={
                    <RefreshControl refreshing={loading} onRefresh={loadInventoryData} />
                }
            >
                {/* Stock As on Date */}
                {/* Filters Applied Section */}
                <View style={styles.filtersSection}>
                    <Text style={styles.filtersLabel}>Filters Applied:</Text>
                    <View style={styles.filterPillsContainer}>
                        <TouchableOpacity
                            style={styles.filterPill}
                            onPress={() => openFilterModal('category')}
                        >
                            <Text style={styles.pillText}>Item Category - {selectedCategory}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.filterPill}
                            onPress={() => openFilterModal('stock')}
                        >
                            <Text style={styles.pillText}>Stock - {selectedStock}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.filterPill}
                            onPress={() => openFilterModal('status')}
                        >
                            <Text style={styles.pillText}>Status - {selectedStatus}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={styles.filterIconButton}
                            onPress={() => openFilterModal('category')}
                        >
                            <Icon name="filter-list" size={20} color="#c6040a" />
                            <Text style={styles.filterIconText}>Filters</Text>
                        </TouchableOpacity>
                        <FiltersModal
                            visible={isFilterModalVisible}
                            onClose={() => setFilterModalVisible(false)}
                            onApplyFilters={(filters) => {
                                setSelectedCategory(filters.category);
                                setSelectedStock(filters.stock);
                                setSelectedStatus(filters.status);
                                setFilterModalVisible(false);
                            }}
                            selectedCategory={selectedCategory}
                            selectedStock={selectedStock}
                            selectedStatus={selectedStatus}
                            categories={allCategories.length > 0 ? allCategories : categories.filter(cat => cat !== 'All')}
                        />
                    </View>
                </View>



                {/* Summary Cards */}
                <View style={styles.summaryRow}>
                    <View style={styles.summaryCard}>
                        <Text style={styles.cardLabel}>No. of Items</Text>
                        <Text style={styles.cardValue}>{summaryData.totalItems}</Text>
                    </View>
                    <TouchableOpacity 
                        style={[styles.summaryCard, selectedStock === 'Low' && styles.summaryCardActive]}
                        onPress={() => setSelectedStock(selectedStock === 'Low' ? 'All' : 'Low')}
                    >
                        <Text style={styles.cardLabel}>Low Stock Items</Text>
                        <Text style={[styles.cardValue, { color: '#d32f2f' }]}>{summaryData.lowStockItems}</Text>
                    </TouchableOpacity>
                    <View style={styles.summaryCard}>
                        <Text style={styles.cardLabel}>Stock Value</Text>
                        <Text style={styles.cardValue}>{summaryData.stockValue}</Text>
                    </View>
                </View>

                {/* Filtered Items */}
                {filteredItems.map((item) => (
                    <TouchableOpacity 
                        key={item.id} 
                        style={styles.itemCard}
                        onPress={() => {
                            router.push({
                                pathname: '/Inventory/item-details/item-details-item-page',
                                params: {
                                    id: item.itemId?.toString() || item.id?.toString() || '',
                                    item: JSON.stringify({
                                        id: item.itemId || item.id,
                                        name: item.itemName,
                                        salePrice: item.salePrice || 0,
                                        purchasePrice: item.purchasePrice || 0,
                                        stock: item.currentStock || 0,
                                    quantity: item.currentStock || 0,
                                    category: item.category || 'Uncategorized',
                                    }),
                                },
                            });
                        }}
                        activeOpacity={0.7}
                    >
                        <View style={styles.itemHeader}>
                            <Text style={styles.itemName}>{item.itemName}</Text>
                            <View style={styles.categoryTag}>
                                <Text style={styles.categoryText}>{item.category || 'Uncategorized'}</Text>
                            </View>
                        </View>
                        <View style={styles.itemDetails}>
                            <View>
                                <Text style={styles.detailLabel}>Stock Value</Text>
                                <Text style={styles.detailValue}>{formatStockValue(item.currentStock, item.purchasePrice)}</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={styles.detailLabel}>Stock Qty</Text>
                                <Text style={[styles.detailValue, item.currentStock === 0 && { color: '#d32f2f' }]}>
                                    {item.currentStock}
                                </Text>
                            </View>
                        </View>
                        {item.itemLocation && (
                            <View style={styles.locationContainer}>
                                <Icon name="location-on" size={14} color="#666" />
                                <Text style={styles.locationText}>{item.itemLocation}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                ))}

                {filteredItems.length === 0 && (
                    <Text style={{ textAlign: 'center', marginTop: 20, color: '#888' }}>
                        No items match the selected filters.
                    </Text>
                )}
            </ScrollView>

        </SafeAreaView>
    );
};

export default StockSummaryScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#eaf4ff',
    },
    headerContainer: {
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: '#fff',
        elevation: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1a1a1a',
    },
    headerIcons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    exportIcon: {
        marginLeft: 12,
        width: 40,
        height: 40,
        backgroundColor: '#c6040a',
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 2,
    },
    pdf: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 13,
        textTransform: 'uppercase',
    },
    xls: {
        color: '#388e3c',
        fontWeight: 'bold',
    },
    scrollViewContent: {
        paddingBottom: 100,
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#fff',
        marginBottom: 8,
    },
    checkbox: {
        marginRight: 8,
    },
    label: {
        fontSize: 16,
        color: '#1a1a1a',
    },
    filtersRow: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingBottom: 12,
        gap: 10,
        justifyContent: 'space-between',
    },
    filterButton: {
        backgroundColor: '#cce5ff',
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 20,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: 10,
        paddingVertical: 12,
    },
    summaryCard: {
        width: '30%',
        backgroundColor: '#fff',
        borderRadius: 10,
        padding: 12,
        alignItems: 'center',
        elevation: 2,
    },
    summaryCardActive: {
        backgroundColor: '#ffe0e0',
        borderWidth: 2,
        borderColor: '#d32f2f',
        elevation: 4,
    },
    cardLabel: {
        fontSize: 13,
        color: '#555',
        marginBottom: 4,
    },
    cardValue: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    itemCard: {
        backgroundColor: '#fff',
        borderRadius: 10,
        padding: 14,
        marginHorizontal: 12,
        marginVertical: 6,
        elevation: 1,
    },
    itemHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    itemName: {
        fontSize: 16,
        fontWeight: '600',
    },
    categoryTag: {
        backgroundColor: '#eeeeee',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    categoryText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#555',
    },
    itemDetails: {
        marginTop: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    detailLabel: {
        fontSize: 12,
        color: '#666',
        marginBottom: 4,
    },
    detailValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1a1a1a',
    },
    locationContainer: {
        marginTop: 8,
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0',
    },
    locationText: {
        fontSize: 12,
        color: '#666',
        marginLeft: 4,
    },

    //   filter section 
    filtersSection: {
        backgroundColor: '#fff',
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 6,
    },
    filtersLabel: {
        fontSize: 14,
        color: '#2576E0',
        marginBottom: 8,
        fontWeight: '500',
    },
    filterPillsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        alignItems: 'center',
    },
    filterPill: {
        backgroundColor: '#f2f2f2',
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 20,
    },
    pillText: {
        fontSize: 13,
        color: '#333',
    },
    filterIconButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        paddingHorizontal: 10,
        backgroundColor: '#eaf4ff',
        borderRadius: 20,
    },
    filterIconText: {
        fontSize: 13,
        color: '#c6040a',
        marginLeft: 4,
        fontWeight: '500',
    },

});
