import * as React from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import Ionicons from "@expo/vector-icons/Ionicons";
import WalletHeader from "./components/WalletHeader";
import { getSalesByUser, type SaleData } from "../../../services/salesStorage";
import { getWalletTransactionsByUser } from "../../../services/walletTransactionStorage";
import { getUserData } from "../../../utils/auth";
import Footer from "../../../components/App_Components/Footer";

interface Transaction {
  id: string;
  type: "top-up" | "sale" | "payment";
  description: string;
  subDescription?: string;
  date: string;
  amount: number;
  source: "wallet" | "bank" | "cash";
  isAutopay?: boolean;
}

const WalletTransactionHistory: React.FC = () => {
  const params = useLocalSearchParams();
  const isCreditOnly = params.creditOnly === "true";
  const isAutopayOnly = params.autopayOnly === "true";
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadTransactions = React.useCallback(async () => {
      try {
        const userData = await getUserData();
        let transactionList: Transaction[] = [];
        
        if (userData?.id) {
          if (isAutopayOnly) {
            // For auto pay history: show only autopay transactions
            const walletTransactions = await getWalletTransactionsByUser(userData.id.toString());
            transactionList = walletTransactions
              .filter((wt) => wt.isAutopay === true)
              .map((wt) => ({
                id: wt.id,
                type: wt.type,
                description: wt.description,
                subDescription: wt.subDescription,
                date: wt.date,
                amount: wt.amount,
                source: wt.source,
                isAutopay: wt.isAutopay,
              }));
          } else if (isCreditOnly) {
            // For credit wallet: show credit transactions (credit added) and credit sales
            // Load credit transactions (when credit is added)
            const walletTransactions = await getWalletTransactionsByUser(userData.id.toString());
            const creditTransactions = walletTransactions
              .filter((wt) => wt.description === "Credit added")
              .map((wt) => ({
                id: wt.id,
                type: wt.type,
                description: wt.description,
                subDescription: wt.subDescription,
                date: wt.date,
                amount: wt.amount,
                source: wt.source,
                isAutopay: wt.isAutopay,
              }));

            // Load credit sales
            const sales = await getSalesByUser(userData.id.toString());
            const creditSales = sales.filter((sale) => sale.paymentMode === "Credit");
            const saleTransactions = creditSales.map((sale, index) => ({
              id: sale.id || `sale-${Date.now()}-${index}`,
              type: "sale" as const,
              description: "Sale",
              subDescription: sale.customerName || "Cash Sale",
              date: sale.date,
              amount: parseFloat(sale.balanceDue || sale.totalAmount || "0"),
              source: "wallet" as const,
              isAutopay: false,
            }));

            // Combine credit transactions and credit sales
            transactionList = [...creditTransactions, ...saleTransactions];
          } else {
            // For business wallet: show only business wallet transactions (exclude credit transactions)
            // Load wallet transactions (top-ups, payments, etc.) - exclude credit added
            const walletTransactions = await getWalletTransactionsByUser(userData.id.toString());
            const businessTransactions = walletTransactions
              .filter((wt) => wt.description !== "Credit added") // Exclude credit transactions
              .map((wt) => ({
                id: wt.id,
                type: wt.type,
                description: wt.description,
                subDescription: wt.subDescription,
                date: wt.date,
                amount: wt.amount,
                source: wt.source,
                isAutopay: wt.isAutopay,
              }));

            // Load sales and convert to transactions - only cash sales for business wallet
            const sales = await getSalesByUser(userData.id.toString());
            const cashSales = sales.filter((sale) => sale.paymentMode === "Cash");
            const saleTransactions = cashSales.map((sale, index) => ({
              id: sale.id || `sale-${Date.now()}-${index}`,
              type: "sale" as const,
              description: "Sale",
              subDescription: sale.customerName || "Cash Sale",
              date: sale.date,
              amount: parseFloat(sale.totalAmount || "0"),
              source: "cash" as const,
              isAutopay: false,
            }));

            // Combine business wallet transactions and cash sales only
            transactionList = [...businessTransactions, ...saleTransactions];
          }
        }

        // Add sample transactions if no transactions exist
        if (transactionList.length === 0 && !isCreditOnly && !isAutopayOnly) {
          const now = new Date();
          transactionList = [
            {
              id: "sample-1",
              type: "top-up",
              description: "Wallet top-up",
              date: new Date(now.getFullYear(), now.getMonth(), 6).toISOString(),
              amount: 1,
              source: "bank",
              isAutopay: false,
            },
            {
              id: "sample-2",
              type: "payment",
              description: "Mobile recharged",
              subDescription: "8766408154",
              date: new Date(now.getFullYear(), now.getMonth(), 3).toISOString(),
              amount: 302,
              source: "wallet",
              isAutopay: false,
            },
            {
              id: "sample-3",
              type: "payment",
              description: "Mobile recharged",
              subDescription: "8766408154",
              date: new Date(now.getFullYear(), now.getMonth() - 2, 4).toISOString(),
              amount: 302,
              source: "wallet",
              isAutopay: false,
            },
            {
              id: "sample-4",
              type: "top-up",
              description: "Wallet top-up",
              date: new Date(now.getFullYear(), now.getMonth() - 7, 30).toISOString(),
              amount: 1000,
              source: "bank",
              isAutopay: true,
            },
          ];
        }

        // Sort by date (newest first)
        transactionList.sort((a, b) => {
          const dateA = new Date(a.date).getTime();
          const dateB = new Date(b.date).getTime();
          return dateB - dateA;
        });

        setTransactions(transactionList);
      } catch (error) {
        console.error("Error loading transactions:", error);
      } finally {
        setLoading(false);
      }
  }, [isCreditOnly, isAutopayOnly]);

  React.useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  // Refresh transactions when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadTransactions();
    }, [loadTransactions])
  );

  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      const day = date.getDate();
      const month = months[date.getMonth()];
      
      // Format time (12-hour format with AM/PM)
      let hours = date.getHours();
      const minutes = date.getMinutes();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // the hour '0' should be '12'
      const minutesStr = minutes < 10 ? '0' + minutes : minutes;
      
      return `${day} ${month}, ${hours}:${minutesStr} ${ampm}`;
    } catch {
      return dateString;
    }
  };

  const getMonthYear = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      const months = [
        "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
        "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
      ];
      return months[date.getMonth()];
    } catch {
      return "";
    }
  };

  const groupTransactionsByMonth = () => {
    const grouped: { [key: string]: Transaction[] } = {};
    transactions.forEach((transaction) => {
      const monthYear = getMonthYear(transaction.date);
      if (!grouped[monthYear]) {
        grouped[monthYear] = [];
      }
      grouped[monthYear].push(transaction);
    });
    return grouped;
  };

  const getTransactionIcon = (type: string, source: string) => {
    if (type === "top-up") {
      return "wallet";
    }
    if (type === "payment") {
      return "phone-portrait"; // Phone icon for mobile recharge
    }
    if (type === "sale") {
      return "flash"; // Lightning bolt for sales
    }
    return "flash";
  };

  const getTransactionIconColor = (type: string) => {
    if (type === "top-up") {
      return "#8B5CF6"; // Purple
    }
    return "#000"; // Black
  };

  const getSourceIcon = (source: string) => {
    if (source === "wallet") {
      return "wallet";
    }
    if (source === "bank") {
      return "infinite";
    }
    return "cash";
  };

  const getSourceIconColor = (source: string) => {
    if (source === "wallet") {
      return "#8B5CF6"; // Purple
    }
    if (source === "bank") {
      return "#2576e0"; // Blue
    }
    return "#000";
  };

  const groupedTransactions = groupTransactionsByMonth();
  const sortedMonths = Object.keys(groupedTransactions).sort((a, b) => {
    const months = [
      "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
      "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
    ];
    return months.indexOf(b) - months.indexOf(a);
  });

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <WalletHeader
        title={
          isAutopayOnly
            ? "AutoPay History"
            : isCreditOnly
            ? "Credit Transaction History"
            : "History"
        }
        onBack={() => router.back()}
        rightSlot={
          <TouchableOpacity onPress={() => {}} activeOpacity={0.7}>
            <Ionicons name="help-circle-outline" size={24} color="#000" />
          </TouchableOpacity>
        }
      />

      {/* Transactions List */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text>Loading...</Text>
          </View>
        ) : sortedMonths.length > 0 ? (
          sortedMonths.map((month) => (
            <View key={month} style={styles.monthSection}>
              <Text style={styles.monthHeader}>{month}</Text>
              {groupedTransactions[month].map((transaction) => (
                <View key={transaction.id} style={styles.transactionItem}>
                  <View style={styles.transactionLeft}>
                    <View
                      style={[
                        styles.transactionIconContainer,
                        {
                          backgroundColor:
                            transaction.type === "top-up"
                              ? "#F3E8FF"
                              : transaction.source === "wallet"
                              ? "#FFF4E6"
                              : "#E8F5E9",
                        },
                      ]}
                    >
                      <Ionicons
                        name={getTransactionIcon(transaction.type, transaction.source)}
                        size={24}
                        color={getTransactionIconColor(transaction.type)}
                      />
                    </View>
                    <View style={styles.transactionDetails}>
                      <Text style={styles.transactionDescription}>
                        {transaction.description}
                      </Text>
                      {transaction.subDescription && (
                        <Text style={styles.transactionSubDescription}>
                          {transaction.subDescription}
                        </Text>
                      )}
                      <Text style={styles.transactionDate}>
                        {formatDate(transaction.date)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.transactionRight}>
                    {transaction.isAutopay && (
                      <View style={styles.autopayBadge}>
                        <Ionicons name="refresh" size={12} color="#8B5CF6" />
                        <Text style={styles.autopayText}>AUTOPAY</Text>
                      </View>
                    )}
                    <Text style={styles.transactionAmount}>
                      ₹{transaction.amount.toFixed(0)}
                    </Text>
                    <View style={styles.debitedFromContainer}>
                      <Text style={styles.debitedFromText}>
                        {isCreditOnly ? "Credited for" : "Debited from"}
                      </Text>
                      <View style={styles.sourceIconContainerRight}>
                        <Ionicons
                          name={getSourceIcon(transaction.source)}
                          size={16}
                          color={getSourceIconColor(transaction.source)}
                        />
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-outline" size={48} color="#ccc" />
            <Text style={styles.emptyText}>No transactions yet</Text>
          </View>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
    paddingTop: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 40,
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
    letterSpacing: 0.5,
  },
  transactionItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#F0F0F0",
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
    marginRight: 14,
  },
  transactionDetails: {
    flex: 1,
    paddingRight: 8,
  },
  transactionDescription: {
    fontSize: 15,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
    lineHeight: 20,
  },
  transactionSubDescription: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 6,
    lineHeight: 18,
  },
  transactionDate: {
    fontSize: 12,
    color: "#999",
    marginTop: 2,
    lineHeight: 16,
  },
  transactionRight: {
    alignItems: "flex-end",
    justifyContent: "flex-start",
    minWidth: 100,
  },
  debitedFromContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    gap: 6,
    justifyContent: "flex-end",
  },
  debitedFromText: {
    fontSize: 12,
    color: "#999",
    fontWeight: "500",
  },
  sourceIconContainerRight: {
    width: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  autopayBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 4,
    backgroundColor: "#F3E8FF",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  autopayText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#8B5CF6",
    letterSpacing: 0.5,
  },
  transactionAmount: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
    marginTop: 16,
  },
});

export default WalletTransactionHistory;

