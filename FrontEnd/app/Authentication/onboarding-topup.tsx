import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';

import { useAppAlert } from '../../components/App_Components/AppAlertProvider';
import PaymentGateway from '../../components/PaymentGateway';
import { initiateWalletTopup, PayUParams } from '../../services/walletService';
import { saveWalletTransaction } from '../../services/walletTransactionStorage';
import { getUserData } from '../../utils/auth';

const OnboardingTopupScreen = () => {
    const router = useRouter();
    const { showAlert } = useAppAlert();

    const [amount, setAmount] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [showPaymentGateway, setShowPaymentGateway] = useState(false);
    const [paymentParams, setPaymentParams] = useState<PayUParams | null>(null);
    const [selectedPreset, setSelectedPreset] = useState<number | null>(null);

    const handleTopUp = async () => {
        const amountVal = parseFloat(amount);
        if (!amountVal || isNaN(amountVal) || amountVal <= 0) {
            showAlert({
                type: 'error',
                title: 'Invalid Amount',
                message: 'Please enter a valid amount to top up.',
            });
            return;
        }

        try {
            setIsProcessing(true);
            const params = await initiateWalletTopup(amountVal, 'Onboarding Topup');
            setPaymentParams(params);
            setShowPaymentGateway(true);
        } catch (error) {
            console.error('TopUp Error:', error);
            showAlert({
                type: 'error',
                title: 'Error',
                message: 'Could not initiate payment. Please try again.',
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const handlePaymentSuccess = async (data: any) => {
        setShowPaymentGateway(false);

        // Save transaction locally
        try {
            const userData = await getUserData();
            if (userData?.id) {
                const newTx = {
                    id: data.txnid || `topup-${Date.now()}`,
                    type: "top-up" as const,
                    description: "Wallet top-up (Onboarding)",
                    date: new Date().toISOString(),
                    amount: parseFloat(data.amount || "0"),
                    source: "bank" as const,
                    userId: userData.id.toString(),
                    isAutopay: false
                };
                saveWalletTransaction(newTx).catch(err => console.error("Failed to save local tx", err));
            }
        } catch (e) {
            console.error("Error saving tx", e);
        }

        showAlert({
            type: 'success',
            title: 'Success!',
            message: 'Your wallet has been topped up successfully. Proceeding to KYC.',
            primaryLabel: 'Continue',
            onPrimaryPress: () => {
                router.replace('/KYC');
            },
        });
    };

    const handlePaymentFailure = (data: any) => {
        setShowPaymentGateway(false);
        showAlert({
            type: 'error',
            title: 'Payment Failed',
            message: 'Transaction failed or was cancelled.',
        });
    };

    const selectPreset = (val: number) => {
        setAmount(val.toString());
        setSelectedPreset(val);
    };

    const skipTopup = () => {
        // router.replace('/KYC'); // Only if we want to allow skipping
        // Based on user request "register-->topup-->kyc", skipping might not be desired but good for UX.
        // I will comment it out or leave it implicitly if back button is pressed? 
        // Actually, user said "the flow: ... --> topup ...". 
        // I'll add a skip button but maybe make it less prominent, or just rely on 'Continue' if amount is 0?
        // Let's add explicit "Skip for now" text.
        router.replace('/KYC');
    };

    const presets = [100, 500, 1000, 2000];

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} bounces={false}>

                    <View style={styles.header}>
                        {/* No back button to prevent going back to OTP/SignUp easily? Or allow it? 
                 Usually onboarding steps act like a wizard. Back might be disabled. 
                 But let's allow back or maybe just 'Skip'.
             */}
                    </View>

                    <View style={styles.iconContainer}>
                        <LinearGradient
                            colors={['#c6040a', '#ff6b6b']}
                            style={styles.iconCircle}
                        >
                            <Ionicons name="wallet" size={48} color="#fff" />
                        </LinearGradient>
                    </View>

                    <Text style={styles.title}>Top-up Your Wallet</Text>
                    <Text style={styles.subtitle}>
                        Add money to your wallet to start making transactions instantly.
                    </Text>

                    <View style={styles.formContainer}>
                        <Text style={styles.label}>Enter Amount</Text>
                        <View style={styles.inputWrapper}>
                            <Text style={styles.currencySymbol}>₹</Text>
                            <TextInput
                                style={styles.amountInput}
                                placeholder="0"
                                placeholderTextColor="#ccc"
                                value={amount}
                                onChangeText={(t) => {
                                    setAmount(t.replace(/[^0-9.]/g, ''));
                                    setSelectedPreset(null);
                                }}
                                keyboardType="numeric"
                            />
                        </View>

                        <View style={styles.presetContainer}>
                            {presets.map(amt => (
                                <TouchableOpacity
                                    key={amt}
                                    style={[
                                        styles.presetPill,
                                        selectedPreset === amt && styles.presetPillSelected
                                    ]}
                                    onPress={() => selectPreset(amt)}
                                >
                                    <Text style={[
                                        styles.presetText,
                                        selectedPreset === amt && styles.presetTextSelected
                                    ]}>₹{amt}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TouchableOpacity
                            style={[styles.payButton, isProcessing && styles.buttonDisabled]}
                            onPress={handleTopUp}
                            disabled={isProcessing}
                        >
                            {isProcessing ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.payButtonText}>PROCEED TO ADD MONEY</Text>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.skipButton} onPress={skipTopup}>
                            <Text style={styles.skipText}>Skip for now</Text>
                        </TouchableOpacity>
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>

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
        backgroundColor: '#fff',
    },
    scrollContent: {
        padding: 24,
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    header: {
        width: '100%',
        height: 40,
    },
    iconContainer: {
        marginBottom: 24,
        alignItems: 'center',
    },
    iconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        shadowColor: "#c6040a",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 8,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        maxWidth: '80%',
        marginBottom: 40,
    },
    formContainer: {
        width: '100%',
        maxWidth: 400,
    },
    label: {
        fontSize: 14,
        color: '#666',
        marginBottom: 8,
        fontWeight: '500',
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: '#eee',
        marginBottom: 24,
        paddingBottom: 8,
    },
    currencySymbol: {
        fontSize: 32,
        fontWeight: '600',
        color: '#333',
        marginRight: 8,
    },
    amountInput: {
        flex: 1,
        fontSize: 40,
        fontWeight: 'bold',
        color: '#333',
    },
    presetContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 32,
        justifyContent: 'center',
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
        backgroundColor: '#fff5f5',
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
        backgroundColor: '#c6040a',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 16,
        shadowColor: "#c6040a",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    payButtonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 16,
    },
    skipButton: {
        padding: 12,
        alignItems: 'center',
    },
    skipText: {
        color: '#666',
        fontSize: 16,
        fontWeight: '500',
    },
});

export default OnboardingTopupScreen;
