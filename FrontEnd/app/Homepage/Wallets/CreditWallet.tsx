import * as React from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Image,
  Animated,
  Easing,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { getUserData, type UserData } from "../../../utils/auth";
import {
  getCreditWallet,
  getBusinessWallet,
  createLoanRequest,
  getLoanRequests,
  type BusinessWalletDTO,
  type CreditRequestDTO,
} from "../../../services/walletService";
import Ionicons from "@expo/vector-icons/Ionicons";
import Footer from "../../../components/App_Components/Footer";
import { ActivityIndicator } from "react-native";
import WalletHeader from "./components/WalletHeader";
import { LinearGradient } from "expo-linear-gradient";
import { formatNumberAsYouType, parseFormattedNumber, formatNumberDisplay } from "../../../utils/numberFormatter";
import { useAppAlert } from "../../../components/App_Components/AppAlertProvider";

// --- Types & Constants ---
const { width } = Dimensions.get("window");

// Format number with commas (Indian numbering system) for amounts >= 5000
const formatAmount = (amount: number): string => {
  if (amount < 5000) {
    return amount.toFixed(0);
  }
  return formatNumberDisplay(amount, false);
};

const CreditWallet: React.FC = () => {
  // --- State ---
  const [userData, setUserData] = React.useState<UserData | null>(null);
  const [loading, setLoading] = React.useState(true);

  // Wallet Data
  const [creditBalance, setCreditBalance] = React.useState(0);
  const [loanBalance, setLoanBalance] = React.useState(0);
  const [loanRequests, setLoanRequests] = React.useState<CreditRequestDTO[]>([]);

  // UI State
  const [isRequestingLoan, setIsRequestingLoan] = React.useState(false);
  const [loanRequestAmount, setLoanRequestAmount] = React.useState("");

  // Subscription State
  // In a real app, this would come from backend. Mocking for now.
  const [hasSubscription, setHasSubscription] = React.useState(true);
  const [showSubscriptionPayment, setShowSubscriptionPayment] = React.useState(false);
  const [isProcessingSubscription, setIsProcessingSubscription] = React.useState(false);
  const [isAnalyzingProfile, setIsAnalyzingProfile] = React.useState(false);

  // Animation values
  const scaleValue = React.useRef(new Animated.Value(1)).current;
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const { showAlert } = useAppAlert();

  // --- Effects ---
  React.useEffect(() => {
    const init = async () => {
      const ud = await getUserData();
      setUserData(ud || null);
      // For demo: check if we stored subscription state locally or fetch from API
      // For now, default to false to show the UI
      setLoading(false);
    };
    init();
  }, []);

  const loadWalletData = React.useCallback(async () => {
    if (!userData?.id || !hasSubscription) return;

    try {
      setLoading(true);
      // Load credit wallet balance
      const creditWallet = await getCreditWallet();
      setCreditBalance(creditWallet.currentBalance || 0);

      // Load business wallet to check loan balance
      const businessWalletResponse = await getBusinessWallet();
      let businessWallet: BusinessWalletDTO;
      if ("wallet" in businessWalletResponse) {
        businessWallet = businessWalletResponse.wallet!;
      } else {
        businessWallet = businessWalletResponse as BusinessWalletDTO;
      }
      setLoanBalance(businessWallet.currentBalance || 0);

      // Load loan requests for this user
      const requests = await getLoanRequests(userData.id);
      setLoanRequests(requests);
    } catch (error) {
      console.error("Error loading wallet data:", error);
    } finally {
      setLoading(false);
    }
  }, [userData?.id, hasSubscription]);

  React.useEffect(() => {
    if (userData?.id && hasSubscription) {
      loadWalletData();
    }
  }, [userData?.id, hasSubscription, loadWalletData]);


  // --- Handlers ---

  const handlePaySubscription = async () => {
    setIsProcessingSubscription(true);

    // Simulate Payment Delay
    setTimeout(() => {
      setIsProcessingSubscription(false);
      setShowSubscriptionPayment(false);
      startAnalysisAnimation();
    }, 2000);
  };

  const startAnalysisAnimation = () => {
    setIsAnalyzingProfile(true);

    // Simulate Analysis (3 seconds)
    setTimeout(() => {
      setIsAnalyzingProfile(false);
      setHasSubscription(true); // Unlock Wallet
      showAlert({
        type: 'success',
        title: 'Congratulations!',
        message: 'You have unlocked a credit limit of ₹2,00,000!',
      });
    }, 3000);
  };

  const handleRequestLoan = async () => {
    const amount = parseFormattedNumber(loanRequestAmount);
    if (!loanRequestAmount || isNaN(amount) || amount <= 0) {
      showAlert({
        type: 'error',
        title: 'Invalid Amount',
        message: 'Please enter a valid amount.',
      });
      return;
    }

    if (amount > 200000) {
      showAlert({
        type: 'error',
        title: 'Limit Exceeded',
        message: 'Withdrawal request cannot exceed ₹2,00,000 (2 lakh) at a time.',
      });
      return;
    }

    if (!userData?.id) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'User not found',
      });
      return;
    }

    try {
      setIsRequestingLoan(true);
      await createLoanRequest(amount);
      showAlert({
        type: 'success',
        title: 'Success',
        message: `Withdrawal request of ₹${formatAmount(amount)} has been submitted.`,
      });
      setLoanRequestAmount("");
      await loadWalletData();
    } catch (error: any) {
      console.error("Error creating loan request:", error);
      const errorMessage =
        error.response?.data || error.message || "Failed to create request";
      showAlert({
        type: 'error',
        title: 'Error',
        message: typeof errorMessage === "string" ? errorMessage : "Failed to create request",
      });
    } finally {
      setIsRequestingLoan(false);
    }
  };

  // --- Renders ---

  if (loading && !isAnalyzingProfile) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={[styles.container, styles.centered]}>
          <ActivityIndicator size="large" color="#c6040a" />
          <Text style={{ marginTop: 12 }}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // 1. Analysis View
  if (isAnalyzingProfile) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]} edges={["top"]}>
        <Animated.View
          style={{
            transform: [{ scale: scaleValue }],
            alignItems: "center",
          }}
        >
          <ActivityIndicator size={60} color="#c6040a" />
          <Text style={styles.analysisTitle}>Analyzing your profile...</Text>
          <Text style={styles.analysisSub}>Checking eligibility for Credit Limit</Text>
        </Animated.View>
      </SafeAreaView>
    );
  }

  // 2. Subscription View (Locked State)
  if (!hasSubscription) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <WalletHeader
          title="Credit Wallet"
          onBack={() => router.back()}
          rightSlot={
            <TouchableOpacity onPress={() => { }}>
              <Ionicons name="help-circle-outline" size={24} color="#000" />
            </TouchableOpacity>
          }
        />
        <ScrollView contentContainerStyle={styles.subscriptionContainer}>
          <View style={styles.lockIconContainer}>
            <Ionicons name="lock-closed" size={80} color="#c6040a" />
          </View>

          <Text style={styles.subHeadline}>Unlock Your Credit Potential</Text>
          <Text style={styles.subDescription}>
            Get instant access to a credit line suitable for your business needs.
          </Text>

          <View style={styles.planCard}>
            <View style={styles.planHeader}>
              <Text style={styles.planTitle}>Premium Credit Access</Text>
              <View style={styles.planBadge}>
                <Text style={styles.planBadgeText}>BEST VALUE</Text>
              </View>
            </View>

            <View style={styles.limitContainer}>
              <Text style={styles.limitLabel}>Credit Limit </Text>
              <Text style={styles.limitAmount}>Up to ₹2,00,000</Text>
            </View>

            <View style={styles.pricingContainer}>
              <Text style={styles.priceOld}>₹999</Text>
              <Text style={styles.priceNew}>₹500</Text>
              <Text style={styles.period}>/ year</Text>
            </View>

            <View style={styles.featuresList}>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={20} color="#c6040a" />
                <Text style={styles.featureText}>Instant Withdrawals</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={20} color="#c6040a" />
                <Text style={styles.featureText}>Low Interest Rates</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={20} color="#c6040a" />
                <Text style={styles.featureText}>Flexible Repayment</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.subscribeButton}
              onPress={() => setShowSubscriptionPayment(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.subscribeButtonText}>Pay ₹500 & Unlock</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </TouchableOpacity>
          </View>

          <Text style={styles.termsText}>
            By continuing, you agree to our Terms & Conditions and Credit Policy.
          </Text>
        </ScrollView>

        {/* Payment Confirmation Modal */}
        <Modal
          visible={showSubscriptionPayment}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowSubscriptionPayment(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.paymentModal}>
              <Text style={styles.paymentModalTitle}>Confirm Subscription</Text>
              <Text style={styles.paymentModalAmount}>₹500.00</Text>
              <Text style={styles.paymentModalDesc}>
                Yearly subscription for Credit Wallet
              </Text>

              <TouchableOpacity
                style={styles.payNowButton}
                onPress={handlePaySubscription}
                disabled={isProcessingSubscription}
              >
                {isProcessingSubscription ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.payNowText}>PAY NOW</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelPaymentButton}
                onPress={() => setShowSubscriptionPayment(false)}
                disabled={isProcessingSubscription}
              >
                <Text style={styles.cancelPaymentText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  // 3. Main Wallet View (Unlocked)
  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <WalletHeader
        title="Credit Wallet"
        onBack={() => router.back()}
        rightSlot={
          <TouchableOpacity
            onPress={() => showAlert({
              type: 'info',
              title: 'Help',
              message: 'Credit Wallet help information',
            })}
            activeOpacity={0.7}
          >
            <Ionicons name="help-circle-outline" size={24} color="#000" />
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Available Limit Card */}
        <View style={styles.balanceCard}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.sectionTitle}>Available Credit Limit</Text>
            <Ionicons name="shield-checkmark" size={20} color="#c6040a" />
          </View>

          <Text style={styles.balanceAmount}>₹{formatAmount(creditBalance)}</Text>

          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBarFill, { width: `${(creditBalance / 200000) * 100}%` }]} />
          </View>
          <Text style={styles.limitInfo}>Total Limit: ₹2,00,000</Text>

          {/* New Loan Request Option */}


          <View style={{ marginTop: 12, backgroundColor: '#FFF5F5', padding: 10, borderRadius: 8 }}>
            <Text style={{ fontSize: 11, color: '#666', lineHeight: 16 }}>
              <Text style={{ fontWeight: '700', color: '#c6040a' }}>Note: </Text>
              Loan requests are subject to Admin approval based on your requirements.
              Installments will be automatically deducted from your <Text style={{ fontWeight: '600' }}>Business Wallet</Text>.
              Please ensure sufficient balance or Top-Up monthly.
            </Text>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Action Section */}
          <View style={styles.loanRequestSection}>
            <Text style={styles.sectionTitle}>Withdraw to Business Wallet</Text>
            {loanBalance > 0 && (
              <View style={styles.warningContainer}>
                <Ionicons name="warning-outline" size={16} color="#FF9800" />
                <Text style={styles.warningText}>
                  Outstanding due: ₹{formatAmount(loanBalance)}. Clear dues to withdraw more.
                </Text>
              </View>
            )}

            <View style={styles.inputContainer}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="Enter Amount"
                placeholderTextColor="#999"
                value={loanRequestAmount}
                onChangeText={(text) => {
                  const formatted = formatNumberAsYouType(text, false);
                  const amount = parseFormattedNumber(formatted);
                  if (!formatted || amount <= 200000) {
                    setLoanRequestAmount(formatted);
                  }
                }}
                keyboardType="numeric"
                editable={!isRequestingLoan && loanBalance === 0}
              />
            </View>

            {/* Quick Amount Pills */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsContainer}>
              {[5000, 10000, 25000, 50000].map(amt => (
                <TouchableOpacity
                  key={amt}
                  style={styles.pill}
                  onPress={() => setLoanRequestAmount(amt.toString())}
                  disabled={isRequestingLoan || loanBalance > 0}
                >
                  <Text style={styles.pillText}>₹{formatAmount(amt)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={[
                styles.requestButton,
                loanRequestAmount && parseFloat(loanRequestAmount) > 0 && !isRequestingLoan && loanBalance === 0
                  ? styles.requestButtonEnabled
                  : styles.requestButtonDisabled,
              ]}
              onPress={handleRequestLoan}
              activeOpacity={0.7}
              disabled={
                !loanRequestAmount ||
                parseFloat(loanRequestAmount) <= 0 ||
                isRequestingLoan ||
                loanBalance > 0
              }
            >
              {isRequestingLoan ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text
                  style={[
                    styles.requestButtonText,
                    loanRequestAmount && parseFloat(loanRequestAmount) > 0 && loanBalance === 0
                      ? styles.requestButtonTextEnabled
                      : styles.requestButtonTextDisabled,
                  ]}
                >
                  WITHDRAW NOW
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Transactions / Loan Requests */}
        {loanRequests.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.historyTitle}>Recent Withdrawals</Text>
            {loanRequests.map((request) => (
              <View key={request.id} style={styles.loanRequestItem}>
                <View style={styles.loanRequestInfo}>
                  <Text style={styles.loanRequestNumber}>Ref #{request.requestNumber}</Text>
                  <Text style={styles.loanRequestDate}>{new Date(request.createdAt).toLocaleDateString()}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.loanRequestAmount}>₹{formatAmount(request.requestedAmount)}</Text>
                  <Text style={[styles.statusText,
                  request.status === 'ACCEPTED' ? { color: '#c6040a' } :
                    request.status === 'REJECTED' ? { color: '#F44336' } :
                      { color: '#FF9800' }
                  ]}>{request.status}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

      </ScrollView>
      <Footer />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },

  // Subscription Styles
  subscriptionContainer: {
    padding: 24,
    alignItems: 'center',
    paddingBottom: 40,
  },
  lockIconContainer: {
    marginBottom: 20,
    marginTop: 40,
  },
  subHeadline: {
    fontSize: 24,
    fontWeight: '800',
    color: '#333',
    textAlign: 'center',
    marginBottom: 10,
  },
  subDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  planCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '100%',
    padding: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#eee',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  planTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  planBadge: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  planBadgeText: {
    color: '#FF9800',
    fontWeight: '700',
    fontSize: 10,
  },
  limitContainer: {
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
  },
  limitLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  limitAmount: {
    fontSize: 28,
    fontWeight: '800',
    color: '#c6040a',
  },
  pricingContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginBottom: 24,
  },
  priceOld: {
    fontSize: 18,
    color: '#999',
    textDecorationLine: 'line-through',
    marginRight: 8,
  },
  priceNew: {
    fontSize: 32,
    fontWeight: '800',
    color: '#333',
  },
  period: {
    fontSize: 16,
    color: '#666',
    marginLeft: 4,
  },
  featuresList: {
    marginBottom: 24,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    marginLeft: 12,
    fontSize: 15,
    color: '#444',
  },
  subscribeButton: {
    backgroundColor: '#c6040a',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  subscribeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  termsText: {
    marginTop: 20,
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },

  // Animation View
  analysisTitle: {
    marginTop: 20,
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  analysisSub: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },

  // Main Wallet Styles
  balanceCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#c6040a",
    marginBottom: 8,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#F1F1F1',
    borderRadius: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#c6040a',
    borderRadius: 4,
  },
  limitInfo: {
    fontSize: 12,
    color: '#666',
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: "#E0E0E0",
    marginVertical: 20,
  },
  loanRequestSection: {
    marginTop: 0,
  },
  warningContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF5E6",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  warningText: {
    fontSize: 13,
    color: "#FF9800",
    marginLeft: 8,
    flex: 1,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
    backgroundColor: "#FAFAFA",
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: "600",
    color: "#000",
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 18,
    color: "#000",
    padding: 0,
  },
  pillsContainer: {
    gap: 8,
    marginBottom: 20,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EEE',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
  },
  requestButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
  },
  requestButtonEnabled: {
    backgroundColor: "#c6040a",
  },
  requestButtonDisabled: {
    backgroundColor: "#E0E0E0",
  },
  requestButtonText: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  requestButtonTextEnabled: {
    color: "#fff",
  },
  requestButtonTextDisabled: {
    color: "#666",
  },
  historySection: {
    marginTop: 8,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    color: '#333',
    marginLeft: 4,
  },
  loanRequestItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#eee',
  },
  loanRequestInfo: {
    flex: 1,
  },
  loanRequestNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: "#333",
    marginBottom: 4,
  },
  loanRequestDate: {
    fontSize: 12,
    color: '#999',
  },
  loanRequestAmount: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
    marginBottom: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  paymentModal: {
    backgroundColor: '#fff',
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  paymentModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  paymentModalAmount: {
    fontSize: 40,
    fontWeight: '800',
    color: '#c6040a',
    marginBottom: 8,
  },
  paymentModalDesc: {
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
  },
  payNowButton: {
    backgroundColor: '#c6040a',
    width: '100%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  payNowText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  cancelPaymentButton: {
    padding: 12,
  },
  cancelPaymentText: {
    color: '#999',
    fontWeight: '600',
  },
  actionButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#FF9800',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
});

export default CreditWallet;
