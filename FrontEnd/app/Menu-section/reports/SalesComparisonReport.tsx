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
import { getSalesComparisonReport, SalesComparisonReportDTO } from "@/services/reportService";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

const SalesComparisonReport: React.FC = () => {
  const [loading, setLoading] = React.useState(false);
  const [reports, setReports] = React.useState<SalesComparisonReportDTO[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const { showAlert } = useAppAlert();

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getSalesComparisonReport();
      setReports(data);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to fetch sales comparison report";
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
        <Text style={styles.headerTitle}>Sales Comparison</Text>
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
              <Ionicons name="bar-chart-outline" size={48} color="#ccc" />
              <Text style={styles.emptyText}>No sales comparison data found</Text>
            </View>
          ) : (
            reports.map((report, index) => (
              <View key={index} style={styles.reportCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.period}>{report.period}</Text>
                  {report.growthPercentage !== 0 && (
                    <View style={[
                      styles.growthBadge,
                      report.growthPercentage > 0 ? styles.positiveGrowth : styles.negativeGrowth
                    ]}>
                      <Ionicons
                        name={report.growthPercentage > 0 ? "trending-up" : "trending-down"}
                        size={16}
                        color={report.growthPercentage > 0 ? "#28a745" : "#dc3545"}
                      />
                      <Text style={[
                        styles.growthText,
                        report.growthPercentage > 0 ? styles.positiveText : styles.negativeText
                      ]}>
                        {report.growthPercentage > 0 ? "+" : ""}{report.growthPercentage.toFixed(2)}%
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.comparisonGrid}>
                  <View style={styles.comparisonItem}>
                    <Text style={styles.comparisonLabel}>Transactions</Text>
                    <Text style={styles.comparisonValue}>{report.transactionCount}</Text>
                  </View>
                  <View style={styles.comparisonItem}>
                    <Text style={styles.comparisonLabel}>Total Sales</Text>
                    <Text style={styles.comparisonValue}>{formatCurrency(report.totalSales)}</Text>
                  </View>
                  <View style={styles.comparisonItem}>
                    <Text style={styles.comparisonLabel}>Received</Text>
                    <Text style={styles.comparisonValue}>{formatCurrency(report.totalReceived)}</Text>
                  </View>
                  <View style={styles.comparisonItem}>
                    <Text style={styles.comparisonLabel}>Outstanding</Text>
                    <Text style={[styles.comparisonValue, styles.outstandingValue]}>
                      {formatCurrency(report.outstanding)}
                    </Text>
                  </View>
                  <View style={styles.comparisonItem}>
                    <Text style={styles.comparisonLabel}>Avg Transaction</Text>
                    <Text style={styles.comparisonValue}>
                      {formatCurrency(report.averageTransactionValue)}
                    </Text>
                  </View>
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  period: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  growthBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  positiveGrowth: {
    backgroundColor: "#d4edda",
  },
  negativeGrowth: {
    backgroundColor: "#f8d7da",
  },
  growthText: {
    fontSize: 12,
    fontWeight: "600",
  },
  positiveText: {
    color: "#155724",
  },
  negativeText: {
    color: "#721c24",
  },
  comparisonGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  comparisonItem: {
    width: "48%",
    padding: 12,
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
  },
  comparisonLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  comparisonValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
  },
  outstandingValue: {
    color: "#ff4444",
  },
});

export default SalesComparisonReport;

