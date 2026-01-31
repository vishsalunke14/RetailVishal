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
import { getAgingReport, AgingReportDTO } from "@/services/reportService";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

const AgingReport: React.FC = () => {
  const [loading, setLoading] = React.useState(false);
  const [reports, setReports] = React.useState<AgingReportDTO[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [partyType, setPartyType] = React.useState<string>("CUSTOMER");
  const { showAlert } = useAppAlert();

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAgingReport(partyType);
      setReports(data);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to fetch aging report";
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
  }, [partyType]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-GB");
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Aging Report</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterTab, partyType === "CUSTOMER" && styles.filterTabActive]}
          onPress={() => setPartyType("CUSTOMER")}
        >
          <Text style={[styles.filterTabText, partyType === "CUSTOMER" && styles.filterTabTextActive]}>
            Customers
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, partyType === "SUPPLIER" && styles.filterTabActive]}
          onPress={() => setPartyType("SUPPLIER")}
        >
          <Text style={[styles.filterTabText, partyType === "SUPPLIER" && styles.filterTabTextActive]}>
            Suppliers
          </Text>
        </TouchableOpacity>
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
      ) : reports.length === 0 ? (
        <View style={styles.centerContainer}>
          <Ionicons name="document-text-outline" size={48} color="#ccc" />
          <Text style={styles.emptyText}>No aging data found</Text>
        </View>
      ) : (
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={true}>
          {reports.map((report, index) => (
            <View key={index} style={styles.reportCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.partyName}>{report.partyName}</Text>
                <Text style={styles.totalOutstanding}>
                  {formatCurrency(report.totalOutstanding)}
                </Text>
              </View>

              <View style={styles.agingBreakdown}>
                <View style={styles.agingRow}>
                  <Text style={styles.agingLabel}>Not Due (0-30 days):</Text>
                  <Text style={styles.agingValue}>{formatCurrency(report.notDue)}</Text>
                </View>
                <View style={styles.agingRow}>
                  <Text style={styles.agingLabel}>31-60 days:</Text>
                  <Text style={styles.agingValue}>{formatCurrency(report.days31to60)}</Text>
                </View>
                <View style={styles.agingRow}>
                  <Text style={styles.agingLabel}>61-90 days:</Text>
                  <Text style={styles.agingValue}>{formatCurrency(report.days61to90)}</Text>
                </View>
                <View style={styles.agingRow}>
                  <Text style={styles.agingLabel}>91-120 days:</Text>
                  <Text style={styles.agingValue}>{formatCurrency(report.days91to120)}</Text>
                </View>
                <View style={styles.agingRow}>
                  <Text style={styles.agingLabel}>Over 120 days:</Text>
                  <Text style={[styles.agingValue, styles.overdueText]}>
                    {formatCurrency(report.over120Days)}
                  </Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.footerText}>
                  Last Transaction: {formatDate(report.lastTransactionDate)}
                </Text>
                <Text style={styles.footerText}>
                  Invoices: {report.invoiceCount}
                </Text>
              </View>
            </View>
          ))}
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
  filterContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: "#f5f5f5",
    alignItems: "center",
  },
  filterTabActive: {
    backgroundColor: "#c6040a",
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#666",
  },
  filterTabTextActive: {
    color: "#fff",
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
  partyName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    flex: 1,
  },
  totalOutstanding: {
    fontSize: 16,
    fontWeight: "700",
    color: "#c6040a",
  },
  agingBreakdown: {
    marginBottom: 12,
  },
  agingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  agingLabel: {
    fontSize: 14,
    color: "#666",
    flex: 1,
  },
  agingValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
  },
  overdueText: {
    color: "#ff4444",
    fontWeight: "600",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  footerText: {
    fontSize: 12,
    color: "#999",
  },
});

export default AgingReport;

