import * as React from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getStockSummaryByCategory, StockSummaryByCategoryDTO } from "@/services/reportService";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

const StockSummaryByCategory: React.FC = () => {
  const [loading, setLoading] = React.useState(false);
  const [reports, setReports] = React.useState<StockSummaryByCategoryDTO[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const { showAlert } = useAppAlert();

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getStockSummaryByCategory();
      setReports(data);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to fetch stock summary report";
      setError(errorMessage);
      showAlert({
        type: 'error',
        title: 'Error',
        message: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchData();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Stock by Category</Text>
        <View style={styles.placeholder} />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#c6040a" />
          <Text style={styles.loadingText}>Loading report...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle" size={48} color="#ff4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchData}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={true}>
          {reports.length === 0 ? (
            <View style={styles.centerContainer}>
              <Ionicons name="cube-outline" size={48} color="#ccc" />
              <Text style={styles.emptyText}>No stock data found</Text>
            </View>
          ) : (
            reports.map((report, index) => (
              <View key={index} style={styles.reportCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.categoryName}>{report.categoryName}</Text>
                </View>

                <View style={styles.stockGrid}>
                  <View style={styles.stockItem}>
                    <Text style={styles.stockLabel}>Items</Text>
                    <Text style={styles.stockValue}>{report.itemCount}</Text>
                  </View>
                  <View style={styles.stockItem}>
                    <Text style={styles.stockLabel}>Total Stock</Text>
                    <Text style={styles.stockValue}>{report.totalStock}</Text>
                  </View>
                  <View style={styles.stockItem}>
                    <Text style={styles.stockLabel}>Stock Value</Text>
                    <Text style={styles.stockValue}>{formatCurrency(report.totalStockValue)}</Text>
                  </View>
                  <View style={styles.stockItem}>
                    <Text style={styles.stockLabel}>Avg Value</Text>
                    <Text style={styles.stockValue}>{formatCurrency(report.averageStockValue)}</Text>
                  </View>
                </View>

                <View style={styles.alertsContainer}>
                  {report.lowStockItems > 0 && (
                    <View style={styles.alertBadge}>
                      <Ionicons name="warning" size={16} color="#ff9800" />
                      <Text style={styles.alertText}>{report.lowStockItems} Low Stock</Text>
                    </View>
                  )}
                  {report.outOfStockItems > 0 && (
                    <View style={[styles.alertBadge, styles.criticalBadge]}>
                      <Ionicons name="alert-circle" size={16} color="#dc3545" />
                      <Text style={[styles.alertText, styles.criticalText]}>
                        {report.outOfStockItems} Out of Stock
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f7fa",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  placeholder: {
    width: 40,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#666",
  },
  errorText: {
    marginTop: 12,
    fontSize: 14,
    color: "#ff4444",
    textAlign: "center",
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: "#c6040a",
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: "#999",
  },
  scrollView: {
    flex: 1,
  },
  reportCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  categoryName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  stockGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 12,
  },
  stockItem: {
    width: "48%",
    padding: 12,
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
  },
  stockLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  stockValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
  },
  alertsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  alertBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "#fff3cd",
  },
  criticalBadge: {
    backgroundColor: "#f8d7da",
  },
  alertText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#856404",
  },
  criticalText: {
    color: "#721c24",
  },
});

export default StockSummaryByCategory;

