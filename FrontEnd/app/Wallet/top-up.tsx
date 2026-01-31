import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    TouchableWithoutFeedback,
    Keyboard,
    ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { initiateWalletTopup } from '../../services/walletService';
import { getUserData, type UserData } from '../../utils/auth';
import Toast from 'react-native-toast-message';

export default function WalletTopUp() {
    const params = useLocalSearchParams();
    const currentBalance = params.currentBalance || '0';

    const [amount, setAmount] = useState('');
    const [purpose, setPurpose] = useState('');
    const [amountError, setAmountError] = useState('');
    const [purposeError, setPurposeError] = useState('');
    const [loading, setLoading] = useState(false);

    const [focusedField, setFocusedField] = useState<string | null>(null);
    const [userData, setUserData] = useState<UserData | null>(null);

    React.useEffect(() => {
        getUserData().then(setUserData);
    }, []);

    const purposeChips = ["Commission", "EMI", "Recharge", "Wallet Balance", "Other"];

    const handleAmountChange = (text: string) => {
        const numericValue = text.replace(/[^0-9]/g, '');
        setAmount(numericValue);

        if (numericValue && parseInt(numericValue) < 499) {
            setAmountError('Minimum top-up amount is ₹499');
        } else {
            setAmountError('');
        }
    };

    const handleChipPress = (chip: string) => {
        setPurpose(chip);
        setPurposeError('');
        Keyboard.dismiss();
    };

    const validate = (): boolean => {
        let ok = true;
        const num = parseInt(amount, 10) || 0;
        if (!amount || num < 499) {
            setAmountError('Minimum top-up amount is ₹499');
            ok = false;
        } else setAmountError('');
        if (!purpose.trim()) {
            setPurposeError('Purpose of deposit is required');
            ok = false;
        } else setPurposeError('');
        return ok;
    };

    const handleProceed = async () => {
        if (!validate() || loading) return;
        setLoading(true);
        try {
            if (!userData) {
                // Try reloading if missing
                const data = await getUserData();
                if (!data) throw new Error("User session not found. Please login again.");
                setUserData(data);
            }

            // Re-check userData (it might be set from await above, but safe way is to use variable)
            const currentUser = userData || await getUserData();
            if (!currentUser) throw new Error("User session missing");

            const safeUserId = currentUser.id || currentUser.userId || (currentUser as any)?.user_id;

            const payload = await initiateWalletTopup(
                parseInt(amount, 10),
                purpose.trim(),
                safeUserId,
                currentUser.email,
                currentUser.businessName || currentUser.username
            );
            router.push({
                pathname: '/Wallet/payu',
                params: {
                    paymentData: JSON.stringify(payload),
                    amount: payload.amount,
                    purpose: purpose.trim(),
                    currentBalance: String(currentBalance || '0'),
                },
            });
        } catch (err: any) {
            const msg = err?.response?.data?.error ?? err?.response?.data?.message ?? err?.message ?? 'Failed to initiate top-up. Please try again.';
            Toast.show({ type: 'error', text1: 'Error', text2: String(msg) });
        } finally {
            setLoading(false);
        }
    };

    const isAmountValid = amount && parseInt(amount) >= 499;
    const isFormValid = isAmountValid && purpose.trim().length > 0;

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Top Up Business Wallet</Text>
                <View style={{ width: 40 }} />
            </View>

            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    style={styles.content}
                >
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
                        {/* Balance Card */}
                        <View style={styles.cardContainer}>
                            <LinearGradient
                                colors={['#ffffff', '#f8fafc']}
                                style={styles.balanceCard}
                            >
                                <View style={styles.balanceHeader}>
                                    <View>
                                        <Text style={styles.balanceLabel}>Current Balance</Text>
                                        <Text style={styles.balanceAmount}>
                                            ₹ {parseInt(currentBalance.toString()).toLocaleString('en-IN')}
                                        </Text>
                                    </View>
                                    <View style={styles.iconContainer}>
                                        <Ionicons name="wallet-outline" size={24} color="#c6040a" />
                                    </View>
                                </View>
                            </LinearGradient>
                        </View>

                        {/* Amount Field */}
                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Enter Amount</Text>
                            <View style={[
                                styles.inputWrapper,
                                focusedField === 'amount' && styles.inputWrapperFocused,
                                !!amountError && styles.inputWrapperError
                            ]}>
                                <Text style={styles.currencySymbol}>₹</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Minimum ₹499"
                                    placeholderTextColor="#94A3B8"
                                    keyboardType="numeric"
                                    value={amount}
                                    onChangeText={handleAmountChange}
                                    onFocus={() => setFocusedField('amount')}
                                    onBlur={() => setFocusedField(null)}
                                />
                            </View>
                            {amountError ? (
                                <View style={styles.errorContainer}>
                                    <Ionicons name="alert-circle-outline" size={14} color="#EF4444" />
                                    <Text style={styles.errorText}>{amountError}</Text>
                                </View>
                            ) : null}
                        </View>

                        {/* Purpose Field */}
                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Purpose of Deposit</Text>
                            <View style={[
                                styles.inputWrapper,
                                focusedField === 'purpose' && styles.inputWrapperFocused,
                                !!purposeError && styles.inputWrapperError
                            ]}>
                                <TextInput
                                    style={styles.input}
                                    placeholder="e.g. Commission, EMI, Recharge, Other"
                                    placeholderTextColor="#94A3B8"
                                    value={purpose}
                                    onChangeText={(t) => { setPurpose(t); if (t.trim()) setPurposeError(''); }}
                                    onFocus={() => setFocusedField('purpose')}
                                    onBlur={() => setFocusedField(null)}
                                />
                            </View>
                            {purposeError ? (
                                <View style={styles.errorContainer}>
                                    <Ionicons name="alert-circle-outline" size={14} color="#EF4444" />
                                    <Text style={styles.errorText}>{purposeError}</Text>
                                </View>
                            ) : null}
                            <Text style={styles.helperText}>This helps us track your wallet usage</Text>

                            {/* Chips */}
                            <View style={styles.chipsContainer}>
                                {purposeChips.map((chip) => (
                                    <TouchableOpacity
                                        key={chip}
                                        style={[
                                            styles.chip,
                                            purpose === chip && styles.chipActive
                                        ]}
                                        onPress={() => handleChipPress(chip)}
                                    >
                                        <Text style={[
                                            styles.chipText,
                                            purpose === chip && styles.chipTextActive
                                        ]}>
                                            {chip}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </ScrollView>

                    {/* Footer Button - Fixed at bottom */}
                    <View style={styles.footer}>
                        <TouchableOpacity
                            style={[styles.button, !isFormValid && styles.buttonDisabled]}
                            onPress={handleProceed}
                            disabled={!isFormValid || loading}
                            activeOpacity={0.8}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.buttonText}>Proceed to Pay</Text>
                            )}
                        </TouchableOpacity>
                    </View>

                </KeyboardAvoidingView>
            </TouchableWithoutFeedback>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#0F172A',
        fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    },
    backButton: {
        padding: 4,
    },
    content: {
        flex: 1,
    },
    cardContainer: {
        padding: 24,
    },
    balanceCard: {
        borderRadius: 20,
        padding: 24,
        backgroundColor: '#fff',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.05,
        shadowRadius: 16,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    balanceHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    balanceLabel: {
        color: '#64748B',
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    balanceAmount: {
        color: '#0F172A',
        fontSize: 32,
        fontWeight: '700',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FEF2F2',
        alignItems: 'center',
        justifyContent: 'center',
    },
    formGroup: {
        paddingHorizontal: 24,
        marginBottom: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#334155',
        marginBottom: 8,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        paddingHorizontal: 16,
        height: 56,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
    inputWrapperFocused: {
        borderColor: '#c6040a',
        borderWidth: 1.5,
    },
    inputWrapperError: {
        borderColor: '#EF4444',
    },
    currencySymbol: {
        fontSize: 20,
        color: '#64748B',
        marginRight: 10,
        fontWeight: '500',
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: '#0F172A',
        height: '100%',
    },
    helperText: {
        fontSize: 13,
        color: '#94A3B8',
        marginTop: 8,
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    errorText: {
        color: '#EF4444',
        fontSize: 13,
        marginLeft: 6,
    },
    chipsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginTop: 16,
    },
    chip: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    chipActive: {
        backgroundColor: '#FEF2F2',
        borderColor: '#c6040a',
    },
    chipText: {
        fontSize: 13,
        color: '#64748B',
        fontWeight: '500',
    },
    chipTextActive: {
        color: '#c6040a',
        fontWeight: '600',
    },
    footer: {
        padding: 24,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    button: {
        backgroundColor: '#c6040a',
        paddingVertical: 18,
        borderRadius: 14,
        alignItems: 'center',
        shadowColor: '#c6040a',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 4,
    },
    buttonDisabled: {
        backgroundColor: '#E2E8F0',
        shadowOpacity: 0,
        elevation: 0,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        letterSpacing: 0.5,
    },
});
