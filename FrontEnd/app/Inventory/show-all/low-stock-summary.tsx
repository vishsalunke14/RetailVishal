import * as React from "react";
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/Feather";
import { router } from "expo-router";
import Footer from "../../../components/App_Components/Footer";
import Header from "../../../components/App_Components/header";
import { getUserData, type UserData } from "../../../utils/auth";
import inventoryService from "../../../services/inventoryService";
import LoadingSpinner from "../../../components/App_Components/LoadingSpinner";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

type LowStockItem = {
  itemId: number;
  itemName: string;
  currentStock: number;
  minStockQuantity: number;
};

const LowStockSummary = () => {
  const { showAlert } = useAppAlert();
  const [userData, setUserData] = React.useState<UserData | null>(null);
  const [lowStockItems, setLowStockItems] = React.useState<LowStockItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [stockValue, setStockValue] = React.useState<number>(0);
  const [totalStockQty, setTotalStockQty] = React.useState<number>(0);

  // Load user data for header
  React.useEffect(() => {
    const loadUser = async () => {
      const ud = await getUserData();
      setUserData(ud || null);
    };
    loadUser();
  }, []);

  // Fetch low stock items
  const fetchLowStockItems = async () => {
    if (!userData?.id) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const lowStockData = await inventoryService.getLowStockAlerts();
      
      setLowStockItems(lowStockData);
      
      // Calculate totals
      const totalQty = lowStockData.reduce((sum, item) => sum + (item.currentStock || 0), 0);
      setTotalStockQty(totalQty);
      
      // Calculate stock value - fetch item prices
      let totalValue = 0;
      try {
        // Fetch all items to get prices
        const allItems = await inventoryService.getItems();
        const itemsMap = new Map(allItems.map(item => [item.id, item]));
        
        lowStockData.forEach(lowStockItem => {
          const item = itemsMap.get(lowStockItem.itemId);
          // Use purchase price for stock value calculation
          if (item && item.purchasePrice && lowStockItem.currentStock) {
            totalValue += (item.purchasePrice * lowStockItem.currentStock);
          }
        });
      } catch (priceError) {
        // Continue without stock value - will show 0.00
      }
      
      setStockValue(totalValue);
    } catch (err: any) {
      console.error('❌ Error fetching low stock items:', err);
      setError('Failed to load low stock items');
      showAlert({
        type: 'error',
        title: 'Error',
        message: `Failed to load low stock items: ${err.message || 'Unknown error'}`,
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when user data is available
  React.useEffect(() => {
    if (userData?.id) {
      fetchLowStockItems();
    }
  }, [userData?.id]);



  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right", "bottom"]}>
      <View style={styles.container}>
        {/* Header */}
        
        {/* Back Button */}
        <View style={styles.backButtonContainer}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color="#333" />
            <Text style={styles.backButtonText}>Low Stock Summary</Text>
          </TouchableOpacity>
        </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.filterRow}>
          <Text style={styles.filtersAppliedText}>Filters Applied:</Text>
          <View style={styles.filterBadge}>
            <Text style={styles.filterBadgeText}>Low Stock</Text>
          </View>
        </View>

        <View style={styles.filterDetailsRow}>
          <Text style={styles.filterDetail}>Item Category - All</Text>
          <Text style={styles.filterDetail}>Stock - Low</Text>
          <Text style={styles.filterDetail}>Status - Active</Text>
        </View>

        {/* Loading State */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <LoadingSpinner size={100} />
            <Text style={styles.loadingText}>Loading low stock items...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity 
              style={styles.retryButton} 
              onPress={fetchLowStockItems}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.summaryContainer}>
              <Text style={styles.lowStockItemsLabel}>Low Stock Items</Text>
              <Text style={styles.lowStockCount}>{lowStockItems.length}</Text>

              <Text style={styles.stockValueLabel}>Stock Value:</Text>
              <Text style={styles.stockValueAmount}>₹ {stockValue.toFixed(2)}</Text>

              <Text style={styles.stockQtyLabel}>Stock Qty:</Text>
              <Text style={styles.stockQtyAmount}>{totalStockQty}</Text>
            </View>

            <View style={styles.itemsList}>
              {lowStockItems.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Icon name="check-circle" size={48} color="#4CAF50" />
                  <Text style={styles.emptyText}>No low stock items</Text>
                  <Text style={styles.emptySubtext}>All items are above minimum stock levels</Text>
                </View>
              ) : (
                lowStockItems.map((item, index) => (
                  <View key={item.itemId || index} style={styles.itemRow}>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName}>{item.itemName}</Text>
                      <Text style={styles.itemStockInfo}>
                        Current: {item.currentStock} | Min: {item.minStockQuantity}
                      </Text>
                    </View>
                    <View style={styles.stockIndicator}>
                      <Text style={[
                        styles.stockBadge,
                        item.currentStock <= (item.minStockQuantity * 0.5) ? styles.criticalStock : styles.lowStock
                      ]}>
                        {item.currentStock <= (item.minStockQuantity * 0.5) ? 'Critical' : 'Low'}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
      </View>
      {/* <Footer /> */}
    </SafeAreaView>
  );
};

export default LowStockSummary;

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
  
    // Scrollable content container
    content: {
      padding: 16,
      paddingBottom: 180, // Leave room for footer
    },
  
    // Filter row (label + badge)
    filterRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 12,
    },
    filtersAppliedText: {
      fontSize: 14,
      fontWeight: "500",
      color: "#333",
      marginRight: 8,
    },
    filterBadge: {
      paddingHorizontal: 12,
      paddingVertical: 4,
      backgroundColor: "#fff",
      borderWidth: 1,
      borderColor: "#999",
      borderRadius: 12,
    },
    filterBadgeText: {
      fontSize: 12,
      color: "#333",
    },
  
    // Filter details (multiple filters in a row)
    filterDetailsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 24,
    },
    filterDetail: {
      fontSize: 12,
      color: "#666",
      flex: 1,
      textAlign: "center",
    },
  
    // Summary of low stock
    summaryContainer: {
      backgroundColor: "#fff",
      borderRadius: 8,
      padding: 16,
      elevation: 2,
      shadowColor: "#000",
      shadowOffset: {
        width: 0,
        height: 1,
      },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      marginBottom: 24,
    },
    lowStockItemsLabel: {
      fontSize: 16,
      color: "#333",
    },
    lowStockCount: {
      fontSize: 22,
      fontWeight: "bold",
      color: "#c92323",
      marginBottom: 12,
    },
    stockValueLabel: {
      fontSize: 14,
      color: "#666",
    },
    stockValueAmount: {
      fontSize: 16,
      color: "#333",
      marginBottom: 8,
    },
    stockQtyLabel: {
      fontSize: 14,
      color: "#666",
    },
    stockQtyAmount: {
      fontSize: 16,
      color: "#333",
    },
  
    // Items list section
    itemsList: {
      backgroundColor: "#fff",
      elevation: 2,
      shadowColor: "#000",
      shadowOffset: {
        width: 0,
        height: 1,
      },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      borderRadius: 10,
      padding: 16,
    },
    itemRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: "#E0E0E0",
    },
    itemName: {
      fontSize: 15,
      color: "#333",
    },
    itemValue: {
      fontSize: 15,
      color: "#333",
    },
    itemInfo: {
      flex: 1,
    },
    itemStockInfo: {
      fontSize: 12,
      color: "#666",
      marginTop: 4,
    },
    stockIndicator: {
      marginLeft: 12,
    },
    stockBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
      fontSize: 11,
      fontWeight: "600",
      color: "#fff",
    },
    criticalStock: {
      backgroundColor: "#dc3545",
    },
    lowStock: {
      backgroundColor: "#ffc107",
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
  