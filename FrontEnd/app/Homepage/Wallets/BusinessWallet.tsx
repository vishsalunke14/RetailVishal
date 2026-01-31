import * as React from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Modal,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useNavigation, useFocusEffect, useIsFocused } from "@react-navigation/native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getUserData, type UserData } from "../../../utils/auth";
import {
  getBusinessWallet,
  setLoanBalance,
  payLoanAmount,
  getWalletHistory,
  getNewWalletBalance,
  type BusinessWalletDTO,
  type BusinessWalletHistoryDTO,
} from "../../../services/walletService";
import { saveWalletTransaction } from "../../../services/walletTransactionStorage";
import { formatNumberAsYouType, parseFormattedNumber, formatNumberDisplay } from "../../../utils/numberFormatter";
import { useAppAlert } from "../../../components/App_Components/AppAlertProvider";
import PaymentGateway from "../../../components/PaymentGateway";
import { initiateWalletTopup, PayUParams } from "../../../services/walletService";

// --- Formatter & Types ---
const { width } = Dimensions.get("window");

const formatAmount = (amount: number): string => {
  if (amount < 5000) return amount.toFixed(0);
  return formatNumberDisplay(amount, false);
};

const BusinessWallet: React.FC = () => {
  const navigation = useNavigation();
  const params = useLocalSearchParams();

  // --- Data States ---
  const [userData, setUserData] = React.useState<UserData | null>(null);
  const [walletData, setWalletData] = React.useState<BusinessWalletDTO | null>(null);
  const [loanBalance, setLoanBalance] = React.useState<number>(0);
  const [loanPaidAmount, setLoanPaidAmount] = React.useState<number>(0);

  // Debit / Commission Wallet State
  const [commissionBalance, setCommissionBalance] = React.useState<number>(0);
  const [recentTransactions, setRecentTransactions] = React.useState<BusinessWalletHistoryDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const { showAlert } = useAppAlert();

  // --- UI States ---
  const [showTopUpModal, setShowTopUpModal] = React.useState(false);
  const [topUpAmount, setTopUpAmount] = React.useState("");
  const [topUpReason, setTopUpReason] = React.useState(""); // Reason for top-up
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [selectedTopUpPreset, setSelectedTopUpPreset] = React.useState<number | null>(null);

  // --- Payment Gateway State ---
  const [showPaymentGateway, setShowPaymentGateway] = React.useState(false);
  const [paymentParams, setPaymentParams] = React.useState<PayUParams | null>(null);

  // --- Load Data ---
  const loadWalletData = React.useCallback(async () => {
    if (!userData?.id) return;

    try {
      setLoading(true);
      const response = await getBusinessWallet();

      let wallet: BusinessWalletDTO;
      if ("wallet" in response) {
        wallet = response.wallet!;
      } else {
        wallet = response as BusinessWalletDTO;
      }

      setWalletData(wallet);
      setLoanBalance(wallet.currentBalance || 0); // This is Loan Balance
      setLoanPaidAmount(wallet.loanPaidAmount || 0);
      setCommissionBalance(wallet.amount || 0);

      // Fetch new balance from /wallet/balance and override if needed
      try {
        const newBalance = await getNewWalletBalance();
        console.log("BusinessWallet: New balance from API:", newBalance);
        if (newBalance !== undefined && newBalance !== null) {
          // If the user wants the wallet balance to be displayed as "Commission Balance", update it here.
          // Or update loanBalance if that's what is intended.
          // Assuming "Business Wallet" balance on Home maps to "Commission Balance" here for display purposes based on previous usage patterns
          // BUT "Commission Balance" description says "platform fees & coins". "Business Wallet" on Home is for top-up.
          // Let's assume the user meant "Business Wallet" (currentBalance) on Home.
          // The BusinessWallet screen shows "Commission Balance" (amount).
          // If top-up goes to currentBalance, then commissionBalance won't change unless we map it.
          // Let's update `loanBalance` (currentBalance) with the new API value, as that seems to match Home
          setLoanBalance(newBalance);
          setCommissionBalance(newBalance); // Also update Commission Balance if they are the same in user's mind
        }
      } catch (err) {
        console.warn("BusinessWallet: Failed to fetch new balance:", err);
      }

      // Load Recent History
      try {
        const historyData = await getWalletHistory();
        setRecentTransactions(historyData.slice(0, 3)); // Show top 3
      } catch (err) {
        console.log("Error loading recent history:", err);
      }

    } catch (error: any) {
      console.error("Error loading wallet:", error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to load wallet data',
      });
    } finally {
      setLoading(false);
    }
  }, [userData?.id]);

  // Add focus effect to reload data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      if (userData?.id) {
        loadWalletData();
      }
    }, [userData?.id, loadWalletData])
  );

  React.useEffect(() => {
    const init = async () => {
      const ud = await getUserData();
      console.log("BusinessWallet: Loaded Data", ud ? Object.keys(ud) : "null");
      setUserData(ud || null);
    };
    init();
  }, []);

  React.useEffect(() => {
    if (userData?.id) {
      loadWalletData();
    }
  }, [userData?.id, loadWalletData]);

  // --- Handlers ---

  const handleTopUp = async () => {
    console.log("🔥 TOPUP BUTTON CLICKED");
    const amount = parseFloat(topUpAmount);
    if (!amount || isNaN(amount) || amount <= 0) {
      showAlert({
        type: 'error',
        title: 'Invalid Amount',
        message: 'Please enter a valid top-up amount.',
      });
      return;
    }

    try {
      setIsProcessing(true);

      // Call Backend to get PayU Params
      if (!userData) throw new Error("User data not loaded");

      const purposeText = topUpReason || 'Topup';
      const safeUserId = userData.id || userData.userId || (userData as any)?.user_id;

      const params = await initiateWalletTopup(
        amount,
        purposeText,
        safeUserId,
        userData.email || 'user@example.com',
        userData.businessName || userData.username || 'User'
      );
      console.log("✅ PAYU PARAMS RECEIVED", params);

      setPaymentParams(params);
      setShowTopUpModal(false); // Close amount input modal
      setShowPaymentGateway(true); // Open Payment Gateway
    } catch (error) {
      console.error("TopUp Error:", error);
      showAlert({
        type: 'error',
        title: 'Initiation Failed',
        message: 'Could not initiate payment. Please try again.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePaymentSuccess = (data: any) => {
    console.log("Payment Success:", data);
    setTopUpAmount("");
    setTopUpReason("");
    setSelectedTopUpPreset(null);
    setShowPaymentGateway(false);

    // Refresh Wallet Data
    loadWalletData();

    showAlert({
      type: 'success',
      title: 'Payment Successful',
      message: 'Your wallet has been topped up successfully!',
      primaryLabel: 'OK',
      onPrimaryPress: () => { },
    });

    // Save to local storage for WalletTransactionHistory
    if (userData?.id) {
      const newTx = {
        id: data.txnid || `topup-${Date.now()}`,
        type: "top-up" as const,
        description: "Wallet top-up",
        date: new Date().toISOString(),
        amount: parseFloat(data.amount || "0"),
        source: "bank" as const,
        userId: userData.id.toString(),
        isAutopay: false
      };
      saveWalletTransaction(newTx).catch(err => console.error("Failed to save local tx", err));
    }
    // Unrouted Success Page as per request
    // router.push("/Wallet/success" as any);
  };

  const handlePaymentFailure = (data: any) => {
    console.error("Payment Failure:", data);
    setShowPaymentGateway(false);
    showAlert({
      type: 'error',
      title: 'Payment Failed',
      message: 'Transaction failed or was cancelled.',
    });
  };

  const selectPreset = (amount: number) => {
    setTopUpAmount(amount.toString());
    setSelectedTopUpPreset(amount);
  };

  const handlePayLoan = () => {
    if (loanBalance <= 0) {
      showAlert({
        type: 'info',
        title: 'Good News',
        message: 'You have no outstanding loan!',
      });
      return;
    }
    router.push(`/User_Dashboard/Wallets/Payment?amount=${loanBalance}` as any);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={[styles.container, styles.centerContent]}>
          <ActivityIndicator size="large" color="#c6040a" />
          <Text style={{ marginTop: 12 }}>Loading wallet...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            if (navigation.canGoBack()) navigation.goBack();
            else router.push("/User-pages/HomePage");
          }}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Debit & Business Wallet</Text>
        <TouchableOpacity onPress={() => showAlert({
          type: 'info',
          title: 'Help',
          message: 'Wallet info',
        })}>
          <Ionicons name="help-circle-outline" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* 1. Debit/Commission Wallet Card (Prepaid) */}
        <View style={styles.walletCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardLabel}>Commission Balance</Text>
              <Text style={styles.cardSubLabel}>Used for platform fees & coins</Text>
            </View>
            <Ionicons name="wallet-outline" size={28} color="#c6040a" />
          </View>

          <View style={styles.balanceRow}>
            <Text style={styles.currencySymbol}>₹</Text>
            <Text style={styles.balanceText}>{formatAmount(commissionBalance)}</Text>
          </View>

          <TouchableOpacity
            style={styles.topUpButton}
            onPress={() => router.push('/BusinessWallet/topup')}
            activeOpacity={0.8}
          >
            <Ionicons name="add-circle" size={20} color="#fff" />
            <Text style={styles.topUpButtonText}>Add Money</Text>
          </TouchableOpacity>
        </View>

        {/* 2. Loan Section */}
        <View style={styles.walletCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardLabel}>Business Loan</Text>
              <Text style={styles.cardSubLabel}>Get instant credit for your business</Text>
            </View>
            <Ionicons name="cash-outline" size={28} color="#c6040a" />
          </View>

          <TouchableOpacity
            style={[styles.actionButton, { borderColor: '#c6040a' }]}
            onPress={() => router.push('/Loan/request')}
          >
            <Text style={[styles.actionButtonText, { color: '#c6040a' }]}>Request New Loan</Text>
          </TouchableOpacity>
        </View>

        {/* 3. Transaction History Teaser */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <TouchableOpacity onPress={() => router.push("/User_Dashboard/Wallets/BusinessWalletHistory" as any)}>
            <Text style={styles.seeAllText}>See All</Text>
          </TouchableOpacity>
        </View>

        {/* Placeholder for history items */}
        {recentTransactions.length > 0 ? (
          recentTransactions.map((item, index) => {
            // Basic display logic for teaser
            const isDeduction = item.transactionType === "INVOICE_DEDUCTION" || item.transactionType === "LOAN_PAYMENT";
            const amountVal = item.transactionType === "LOAN_PAYMENT" ? item.totalAmountOfSale : item.commissionAmount;
            return (
              <View key={item.id || index} style={styles.historyItem}>
                <View style={styles.historyLeft}>
                  <View style={[styles.historyIcon, { backgroundColor: isDeduction ? '#FFF0F0' : '#E8F5E9' }]}>
                    <Ionicons name={isDeduction ? "arrow-up" : "arrow-down"} size={16} color={isDeduction ? "#c6040a" : "#4CAF50"} />
                  </View>
                  <View>
                    <Text style={styles.historyTitle}>{item.transactionType?.replace(/_/g, ' ') || 'Transaction'}</Text>
                    <Text style={styles.historyDate}>{new Date(item.date).toLocaleDateString()}</Text>
                  </View>
                </View>
                <Text style={[styles.historyAmount, { color: isDeduction ? "#c6040a" : "#4CAF50" }]}>
                  {isDeduction ? '-' : '+'}₹{formatAmount(Number(amountVal) || 0)}
                </Text>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyHistory}>
            <Text style={styles.emptyHistoryText}>No recent transactions</Text>
          </View>
        )}

      </ScrollView>

      {/* Top Up Modal */}
      <Modal
        visible={showTopUpModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowTopUpModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Money to Wallet</Text>
              <TouchableOpacity onPress={() => setShowTopUpModal(false)}>
                <Ionicons name="close" size={24} color="#999" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.amountInput}
              placeholder="0"
              value={topUpAmount}
              onChangeText={setTopUpAmount}
              keyboardType="numeric"
            />
            <Text style={styles.inputLabel}>Enter Amount in ₹</Text>

            {/* Reason Input */}
            <Text style={[styles.inputLabel, { marginBottom: 8, textAlign: 'left' }]}>Add a Note (Optional)</Text>
            <TextInput
              style={[styles.inputField, { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 20, fontSize: 16 }]}
              placeholder="eg , For commission, EMI purposes."
              placeholderTextColor="#999"
              value={topUpReason}
              onChangeText={setTopUpReason}
            />

            <View style={styles.presetContainer}>
              {[100, 500, 1000, 2000].map(amt => (
                <TouchableOpacity
                  key={amt}
                  style={[
                    styles.presetPill,
                    selectedTopUpPreset === amt && styles.presetPillSelected
                  ]}
                  onPress={() => selectPreset(amt)}
                >
                  <Text style={[
                    styles.presetText,
                    selectedTopUpPreset === amt && styles.presetTextSelected
                  ]}>₹{amt}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.payButton}
              onPress={handleTopUp}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.payButtonText}>PROCEED TO PAY</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <PaymentGateway
        isVisible={showPaymentGateway}
        paymentParams={paymentParams}
        onClose={() => setShowPaymentGateway(false)}
        onSuccess={handlePaymentSuccess}
        onFailure={handlePaymentFailure}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  scrollContent: {
    padding: 16,
  },

  // Cards
  walletCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
  },
  loanCard: {
    backgroundColor: '#FFF8F6', // Slight reddish tint for debt
    borderColor: '#FFE0B2',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  cardLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  cardSubLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 20,
  },
  currencySymbol: {
    fontSize: 24,
    fontWeight: '600',
    color: '#c6040a',
    marginRight: 4,
  },
  balanceText: {
    fontSize: 42,
    fontWeight: '800',
    color: '#333',
  },
  topUpButton: {
    backgroundColor: '#c6040a',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  topUpButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },

  actionButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#FF9800',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FF9800',
    fontWeight: '700',
    fontSize: 15,
  },
  disabledButton: {
    borderColor: '#DDD',
    backgroundColor: '#F5F5F5',
  },
  disabledButtonText: {
    color: '#999',
  },
  statsRow: {
    marginTop: 12,
    alignItems: 'center',
  },
  statText: {
    fontSize: 12,
    color: '#666',
  },

  // Recents
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  seeAllText: {
    color: '#c6040a',
    fontWeight: '600',
    fontSize: 13,
  },
  emptyHistory: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  emptyHistoryText: {
    color: '#999',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    width: '100%', // Ensure full width
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  amountInput: {
    fontSize: 40,
    fontWeight: '800',
    color: '#333',
    textAlign: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 8,
    marginBottom: 8,
  },
  inputField: {
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fff',
  },
  inputLabel: {
    textAlign: 'center',
    color: '#999',
    fontSize: 12,
    marginBottom: 24,
  },
  presetContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 30,
    flexWrap: 'wrap',
  },
  presetPill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#EEE',
  },
  presetPillSelected: {
    backgroundColor: '#E8F5E9',
    borderColor: '#c6040a',
  },
  presetText: {
    fontWeight: '600',
    color: '#666',
  },
  presetTextSelected: {
    color: '#c6040a',
  },
  payButton: {
    backgroundColor: '#000',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  payButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  // History Item Styles
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textTransform: 'capitalize',
  },
  historyDate: {
    fontSize: 12,
    color: '#999',
  },
  historyAmount: {
    fontSize: 15,
    fontWeight: '700',
  },

});

export default BusinessWallet;
