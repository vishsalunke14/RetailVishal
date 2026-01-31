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
import { getStockValuationReport, StockValuationReportDTO } from "@/services/reportService";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

const StockValuationReport: React.FC = () => {
  const [loading, setLoading] = React.useState(false);
  const [reports, setReports] = React.useState<StockValuationReportDTO[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [totalValue, setTotalValue] = React.useState(0);
  const [totalPotentialValue, setTotalPotentialValue] = React.useState(0);
  const { showAlert } = useAppAlert();

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getStockValuationReport();
      setReports(data);
      
      const total = data.reduce((sum, r) => sum + r.stockValue, 0);
      const potential = data.reduce((sum, r) => sum + r.potentialSaleValue, 0);
      setTotalValue(total);
      setTotalPotentialValue(potential);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to fetch stock valuation report";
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
        <Text style={styles.headerTitle}>Stock Valuation</Text>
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
        <>
          {/* Summary */}
          <View style={styles.summaryContainer}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total Stock Value</Text>
              <Text style={styles.summaryValue}>{formatCurrency(totalValue)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Potential Sale Value</Text>
              <Text style={[styles.summaryValue, styles.profitValue]}>
                {formatCurrency(totalPotentialValue)}
              </Text>
            </View>
          </View>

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
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName}>{report.itemName}</Text>
                      {report.itemCode && (
                        <Text style={styles.itemCode}>Code: {report.itemCode}</Text>
                      )}
                      <Text style={styles.category}>{report.category}</Text>
                    </View>
                  </View>

                  <View style={styles.stockInfo}>
                    <View style={styles.stockRow}>
                      <Text style={styles.stockLabel}>Current Stock:</Text>
                      <Text style={styles.stockValue}>
                        {report.currentStock} {report.unit}
                      </Text>
                    </View>
                    <View style={styles.stockRow}>
                      <Text style={styles.stockLabel}>Purchase Price:</Text>
                      <Text style={styles.stockValue}>{formatCurrency(report.purchasePrice)}</Text>
                    </View>
                    <View style={styles.stockRow}>
                      <Text style={styles.stockLabel}>Sale Price:</Text>
                      <Text style={styles.stockValue}>{formatCurrency(report.salePrice)}</Text>
                    </View>
                    <View style={styles.stockRow}>
                      <Text style={styles.stockLabel}>Stock Value:</Text>
                      <Text style={styles.stockValue}>{formatCurrency(report.stockValue)}</Text>
                    </View>
                    <View style={styles.stockRow}>
                      <Text style={styles.stockLabel}>Potential Sale Value:</Text>
                      <Text style={[styles.stockValue, styles.profitValue]}>
                        {formatCurrency(report.potentialSaleValue)}
                      </Text>
                    </View>
                    <View style={styles.stockRow}>
                      <Text style={styles.stockLabel}>Profit Margin:</Text>
                      <Text style={[styles.stockValue, styles.profitValue]}>
                        {formatCurrency(report.profitMargin)}
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </>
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
  summaryContainer: {
    flexDirection: "row",
    padding: 16,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
  },
  profitValue: {
    color: "#28a745",
  },
  scrollView: {
    flex: 1,
  },
  reportCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginBottom: 12,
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
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  itemCode: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  category: {
    fontSize: 12,
    color: "#999",
  },
  stockInfo: {
    gap: 8,
  },
  stockRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  stockLabel: {
    fontSize: 14,
    color: "#666",
    flex: 1,
  },
  stockValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
  },
});

export default StockValuationReport;

