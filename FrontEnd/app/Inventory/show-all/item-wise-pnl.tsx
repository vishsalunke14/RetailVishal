
import * as React from "react";
import { 
  StyleSheet, 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView,
  Image,
  ActivityIndicator
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { router } from "expo-router";
import Footer from "../../../components/App_Components/Footer";
import Header from "../../../components/App_Components/header";
import { getUserData, type UserData } from "../../../utils/auth";
import inventoryService from "../../../services/inventoryService";
import LoadingSpinner from "../../../components/App_Components/LoadingSpinner";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

type ProfitLossItem = {
  itemId: number;
  itemName: string;
  profitLoss: number;
  totalRevenue: number;
  totalCost: number;
  totalQuantitySold: number;
};

const ItemWiseProfitLoss = () => {
  const { showAlert } = useAppAlert();
  const [userData, setUserData] = React.useState<UserData | null>(null);
  const [items, setItems] = React.useState<ProfitLossItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [sortOrder, setSortOrder] = React.useState<'name' | 'profit'>('profit');
  const [dateRange, setDateRange] = React.useState<string>('');

  // Load user data for header
  React.useEffect(() => {
    const loadUser = async () => {
      const ud = await getUserData();
      setUserData(ud || null);
    };
    loadUser();
  }, []);

  // Fetch profit/loss data
  const fetchProfitLoss = async () => {
    if (!userData?.id) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      // Calculate date range for current month
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      
      const startDateStr = startOfMonth.toISOString().split('T')[0];
      const endDateStr = endOfMonth.toISOString().split('T')[0];
      
      // Format for display
      const formattedStart = startOfMonth.toLocaleDateString('en-GB');
      const formattedEnd = endOfMonth.toLocaleDateString('en-GB');
      setDateRange(`${formattedStart} - ${formattedEnd}`);
      
      const profitLossData = await inventoryService.getItemWiseProfitLoss(
        startDateStr,
        endDateStr
      );
      
      // Convert BigDecimal to numbers for frontend
      const formattedData = profitLossData.map((item: any) => ({
        itemId: item.itemId,
        itemName: item.itemName,
        profitLoss: typeof item.profitLoss === 'number' ? item.profitLoss : parseFloat(String(item.profitLoss || '0')),
        totalRevenue: typeof item.totalRevenue === 'number' ? item.totalRevenue : parseFloat(String(item.totalRevenue || '0')),
        totalCost: typeof item.totalCost === 'number' ? item.totalCost : parseFloat(String(item.totalCost || '0')),
        totalQuantitySold: typeof item.totalQuantitySold === 'number' ? item.totalQuantitySold : parseFloat(String(item.totalQuantitySold || '0')),
      }));
      
      setItems(formattedData);
    } catch (err: any) {
      console.error('Error fetching item-wise profit/loss:', err);
      setError('Failed to load profit/loss data');
      showAlert({
        type: 'error',
        title: 'Error',
        message: `Failed to load profit/loss data: ${err.message || 'Unknown error'}`,
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when user data is available
  React.useEffect(() => {
    if (userData?.id) {
      fetchProfitLoss();
    }
  }, [userData?.id]);

  const handleBack = () => {
    router.back();
  };

  const handleSort = () => {
    // Toggle between name and profit sorting
    const newSort = sortOrder === 'name' ? 'profit' : 'name';
    setSortOrder(newSort);
    
    const sorted = [...items].sort((a, b) => {
      if (newSort === 'name') {
        return a.itemName.localeCompare(b.itemName);
      } else {
        return b.profitLoss - a.profitLoss;
      }
    });
    setItems(sorted);
  };

  const handleExport = () => {
    // Handle export functionality
    showAlert({
      type: 'info',
      title: 'Export',
      message: 'Export functionality will be implemented soon',
    });
  };

  const totalProfitLoss = items.reduce((sum, item) => sum + item.profitLoss, 0);

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right", "bottom"]}>
      <View style={styles.container}>
     
        {/* Back Button */}
        <View style={styles.backButtonContainer}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color="#333" />
            <Text style={styles.backButtonText}>Item wise Profit & Loss</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleExport} style={styles.exportButton}>
            <Icon name="download" size={24} color="#333" />
          </TouchableOpacity>
        </View>

      {/* Date Range and Filter */}
      <View style={styles.dateFilterContainer}>
        <View style={styles.dateRangeContainer}>
          <Text style={styles.dateRangeText}>{dateRange || 'Loading...'}</Text>
          <Text style={styles.thisMonthText}>This Month</Text>
        </View>
        
        <TouchableOpacity style={styles.sortButton} onPress={handleSort}>
          <Text style={styles.sortButtonText}>Sort by {sortOrder === 'name' ? 'Profit' : 'Name'}</Text>
          <Icon name="sort" size={16} color="#2576e0" />
        </TouchableOpacity>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Items</Text>
          <Text style={styles.summaryValue}>{items.length}</Text>
        </View>
        <View style={[styles.summaryCard, styles.profitCard]}>
          <Text style={styles.summaryLabel}>Net Profit/Loss</Text>
          <Text 
            style={[
              styles.summaryValue, 
              { color: totalProfitLoss >= 0 ? '#028a06' : '#e74c3c' }
            ]}
          >
            ₹ {Math.abs(totalProfitLoss).toFixed(2)} {totalProfitLoss >= 0 ? 'Profit' : 'Loss'}
          </Text>
        </View>
      </View>

      {/* Items List */}
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <LoadingSpinner size={100} />
            <Text style={styles.loadingText}>Loading profit/loss data...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity 
              style={styles.retryButton} 
              onPress={fetchProfitLoss}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.tableHeader}>
              <Text style={[styles.headerText, { flex: 2 }]}>Item Name</Text>
              <Text style={[styles.headerText, { flex: 1, textAlign: 'right' }]}>Amount</Text>
            </View>

            {items.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Icon name="chart-line" size={48} color="#ccc" />
                <Text style={styles.emptyText}>No sales data found</Text>
                <Text style={styles.emptySubtext}>No items have been sold in this period</Text>
              </View>
            ) : (
              <>
                {items.map((item, index) => (
                  <View 
                    key={item.itemId || index} 
                    style={[
                      styles.itemRow,
                      index < items.length - 1 && styles.itemDivider
                    ]}
                  >
                    <Text style={styles.itemName}>{item.itemName}</Text>
                    <Text 
                      style={[
                        styles.amountText,
                        { color: item.profitLoss >= 0 ? '#028a06' : '#e74c3c' }
                      ]}
                    >
                      ₹ {Math.abs(item.profitLoss).toFixed(2)} {item.profitLoss >= 0 ? '▲' : '▼'}
                    </Text>
                  </View>
                ))}

                {/* Total Row */}
                <View style={[styles.itemRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text 
                    style={[
                      styles.totalAmount,
                      { color: totalProfitLoss >= 0 ? '#028a06' : '#e74c3c' }
                    ]}
                  >
                    ₹ {Math.abs(totalProfitLoss).toFixed(2)} {totalProfitLoss >= 0 ? '▲' : '▼'}
                  </Text>
                </View>
              </>
            )}
          </>
        )}
      </ScrollView>
      </View>
      <Footer />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  backButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginLeft: 12,
  },
  exportButton: {
    padding: 8,
  },
  dateFilterContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  dateRangeContainer: {
    flex: 1,
  },
  dateRangeText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  thisMonthText: {
    fontSize: 12,
    color: '#666',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f7ff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#d0e3ff',
  },
  sortButtonText: {
    fontSize: 14,
    color: '#2576e0',
    marginRight: 8,
    fontWeight: '500',
  },
  summaryContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
    marginHorizontal: 8,
    alignItems: 'center',
    elevation: 2,
  },
  profitCard: {
    backgroundColor: '#e8f5e9',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2576e0',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 180, // Leave room for footer
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#444',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
  },
  itemDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  itemName: {
    fontSize: 15,
    color: '#333',
    flex: 2,
  },
  amountText: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  totalRow: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 16,
    color: '#dc3545',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#c6040a',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default ItemWiseProfitLoss;