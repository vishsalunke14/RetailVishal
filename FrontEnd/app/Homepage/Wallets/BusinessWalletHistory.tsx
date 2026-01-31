import * as React from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useNavigation } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import Ionicons from "@expo/vector-icons/Ionicons";
import WalletHeader from "./components/WalletHeader";
import { getUserData } from "../../../utils/auth";
import { getWalletHistory, type BusinessWalletHistoryDTO } from "../../../services/walletService";
import Footer from "../../../components/App_Components/Footer";

const BusinessWalletHistory: React.FC = () => {
  const navigation = useNavigation();
  const [history, setHistory] = React.useState<BusinessWalletHistoryDTO[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadHistory = React.useCallback(async () => {
    try {
      setLoading(true);
      const userData = await getUserData();
      if (userData?.id) {
        const walletHistory = await getWalletHistory();
        setHistory(walletHistory);
      }
    } catch (error) {
      console.error("Error loading wallet history:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const formatDate = (dateString: string) => {
    try {
      // Handle ISO date format (YYYY-MM-DD) or other formats
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return dateString;
      }
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const formatTime = (timeString: string) => {
    try {
      // Handle time format (HH:mm:ss or HH:mm)
      if (!timeString) return "";
      const [hours, minutes] = timeString.split(":");
      return `${hours}:${minutes}`;
    } catch {
      return timeString || "";
    }
  };

  // Get date for sorting (returns ISO date string for proper sorting)
  const getDateForSorting = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return dateString;
      }
      // Return ISO format for consistent sorting
      return date.toISOString().split("T")[0];
    } catch {
      return dateString;
    }
  };

  const formatAmount = (amount: number): string => {
    if (amount < 1000) {
      return amount.toFixed(2);
    }
    return amount.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  };

  const getTransactionIcon = (transactionType: string) => {
    switch (transactionType) {
      case "INVOICE_DEDUCTION":
        return "receipt-outline";
      case "COMMISSION":
        return "cash-outline";
      case "LOAN_PAYMENT":
        return "wallet-outline";
      case "TOP_UP":
      case "WALLET_TOPUP":
        return "add-circle-outline";
      default:
        return "swap-horizontal-outline";
    }
  };

  const getTransactionColor = (transactionType: string) => {
    switch (transactionType) {
      case "INVOICE_DEDUCTION":
        return "#c6040a";
      case "COMMISSION":
        return "#4CAF50";
      case "LOAN_PAYMENT":
        return "#2196F3";
      case "TOP_UP":
      case "WALLET_TOPUP":
        return "#4CAF50";
      default:
        return "#666";
    }
  };

  const getTransactionTitle = (transactionType: string) => {
    switch (transactionType) {
      case "INVOICE_DEDUCTION":
        return "Invoice Deduction";
      case "COMMISSION":
        return "Commission";
      case "LOAN_PAYMENT":
        return "Pay Loan";
      case "TOP_UP":
      case "WALLET_TOPUP":
        return "Wallet Top-up";
      default:
        return transactionType;
    }
  };

  const getTransactionDescription = (item: BusinessWalletHistoryDTO) => {
    if (item.transactionType === "INVOICE_DEDUCTION") {
      return `0.25% deduction from Invoice ${item.invoiceNumber || "N/A"}`;
    } else if (item.transactionType === "COMMISSION") {
      return `Commission from Invoice ${item.invoiceNumber || "N/A"}`;
    } else if (item.transactionType === "LOAN_PAYMENT") {
      return "";
    } else if (item.transactionType === "TOP_UP" || item.transactionType === "WALLET_TOPUP") {
      return "Added to wallet";
    }
    return item.invoiceNumber || "Transaction";
  };

  // Group transactions by date
  const groupedHistory = React.useMemo(() => {
    const groups: { [key: string]: BusinessWalletHistoryDTO[] } = {};
    history.forEach((item) => {
      const formattedDate = formatDate(item.date);
      if (!groups[formattedDate]) {
        groups[formattedDate] = [];
      }
      groups[formattedDate].push(item);
    });
    return groups;
  }, [history]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={[styles.container, styles.centerContent]}>
          <ActivityIndicator size="large" color="#c6040a" />
          <Text style={{ marginTop: 12 }}>Loading history...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <WalletHeader
        title="Transaction History"
        onBack={() => {
          if (navigation.canGoBack()) {
            navigation.goBack();
          } else {
            router.push("/User_Dashboard/Wallets/BusinessWallet" as any);
          }
        }}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {history.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No transaction history</Text>
            <Text style={styles.emptySubtext}>
              Your business wallet transactions will appear here
            </Text>
          </View>
        ) : (
          <>
            {Object.keys(groupedHistory)
              .sort((a, b) => {
                // Sort dates in descending order (newest first)
                // Find the original date from the first item in each group
                const dateA = groupedHistory[a][0]?.date || "";
                const dateB = groupedHistory[b][0]?.date || "";
                const sortDateA = getDateForSorting(dateA);
                const sortDateB = getDateForSorting(dateB);
                return sortDateB.localeCompare(sortDateA);
              })
              .map((dateKey) => (
                <View key={dateKey} style={styles.monthSection}>
                  <Text style={styles.monthHeader}>{dateKey}</Text>
                  {groupedHistory[dateKey]
                    .sort((a, b) => {
                      // Sort by time within the same date (newest first)
                      return b.createdAt.localeCompare(a.createdAt);
                    })
                    .map((item) => {
                      const iconName = getTransactionIcon(item.transactionType);
                      const iconColor = getTransactionColor(item.transactionType);
                      const title = getTransactionTitle(item.transactionType);
                      const description = getTransactionDescription(item);

                      // Calculate display amount based on transaction type
                      let displayAmount: number = 0;
                      if (item.transactionType === "LOAN_PAYMENT") {
                        // For LOAN_PAYMENT, use totalAmountOfSale
                        const totalAmount = item.totalAmountOfSale;
                        if (totalAmount != null) {
                          displayAmount = typeof totalAmount === 'number'
                            ? totalAmount
                            : typeof totalAmount === 'string'
                              ? parseFloat(totalAmount) || 0
                              : Number(totalAmount) || 0;
                        }
                      } else {
                        // For other transactions, use commissionAmount
                        const commissionAmount = item.commissionAmount;
                        displayAmount = commissionAmount != null
                          ? (typeof commissionAmount === 'number' ? commissionAmount : Number(commissionAmount) || 0)
                          : 0;
                      }

                      return (
                        <View key={item.id} style={styles.transactionItem}>
                          <View style={styles.transactionLeft}>
                            <View
                              style={[
                                styles.transactionIconContainer,
                                { backgroundColor: `${iconColor}15` },
                              ]}
                            >
                              <Ionicons name={iconName} size={24} color={iconColor} />
                            </View>
                            <View style={styles.transactionDetails}>
                              <Text style={styles.transactionDescription}>{title}</Text>
                              {description && (
                                <Text style={styles.transactionSubDescription}>{description}</Text>
                              )}
                              <Text style={styles.transactionDate}>
                                {formatTime(item.time)}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.transactionRight}>
                            <Text
                              style={[
                                styles.transactionAmount,
                                {
                                  color:
                                    item.transactionType === "INVOICE_DEDUCTION"
                                      ? "#c6040a"
                                      : item.transactionType === "LOAN_PAYMENT"
                                        ? "#2196F3"
                                        : "#4CAF50",
                                },
                              ]}
                            >
                              {item.transactionType === "INVOICE_DEDUCTION" ||
                                item.transactionType === "LOAN_PAYMENT"
                                ? "-"
                                : "+"}
                              ₹{formatAmount(displayAmount)}
                            </Text>
                            {item.transactionType === "INVOICE_DEDUCTION" && (
                              <Text style={styles.invoiceTotal}>
                                Invoice: ₹{formatAmount(item.totalAmountOfSale)}
                              </Text>
                            )}
                          </View>
                        </View>
                      );
                    })}
                </View>
              ))}
          </>
        )}
      </ScrollView>

      {/* Footer */}
      <Footer />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#d3e4f4",
  },
  centerContent: {
    justifyContent: "center",
    alignItems: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 100,
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#666",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
  monthSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  monthHeader: {
    fontSize: 12,
    fontWeight: "600",
    color: "#999",
    marginBottom: 12,
    textTransform: "uppercase",
  },
  transactionItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 8,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  transactionLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 1,
  },
  transactionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 14,
    fontWeight: "500",
    color: "#000",
    marginBottom: 4,
  },
  transactionSubDescription: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: "#999",
  },
  transactionRight: {
    alignItems: "flex-end",
    justifyContent: "flex-start",
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  invoiceTotal: {
    fontSize: 11,
    color: "#999",
  },
});

export default BusinessWalletHistory;

