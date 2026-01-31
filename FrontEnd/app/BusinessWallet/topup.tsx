import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput, Button, Appbar, Surface, HelperText, useTheme } from 'react-native-paper';
import { initiateWalletTopup } from '../../services/walletService';

export default function BusinessWalletTopupScreen() {
    const router = useRouter();
    const theme = useTheme();

    const [amount, setAmount] = useState('');
    const [purpose, setPurpose] = useState('');
    const [loading, setLoading] = useState(false);
    const [amountError, setAmountError] = useState('');
    const [purposeError, setPurposeError] = useState('');

    const validate = () => {
        let isValid = true;

        // Validate Amount
        const numAmount = parseFloat(amount);
        if (!amount) {
            setAmountError('Amount is required');
            isValid = false;
        } else if (isNaN(numAmount) || numAmount < 499) {
            setAmountError('Minimum deposit amount is ₹499');
            isValid = false;
        } else {
            setAmountError('');
        }

        // Validate Purpose
        if (!purpose.trim()) {
            setPurposeError('Purpose is required');
            isValid = false;
        } else {
            setPurposeError('');
        }

        return isValid;
    };

    const handleProceed = async () => {
        if (!validate()) return;

        try {
            setLoading(true);
            const res = await initiateWalletTopup(parseFloat(amount), purpose);

            // Navigate to PayU screen with params
            // We pass the response data as a stringified object or individual params
            // Using individual params to be safe with URL encoding
            router.push({
                pathname: '/BusinessWallet/payu',
                params: {
                    paymentData: JSON.stringify(res)
                }
            });
        } catch (error: any) {
            console.error('Topup Error Full Object:', JSON.stringify(error));
            if (error.response) {
                console.error('Topup Error Response Data:', JSON.stringify(error.response.data));
                console.error('Topup Error Status:', error.response.status);
            }

            const paramMsg = error.response?.data?.message || error.response?.data?.error;
            const displayMsg = typeof paramMsg === 'string' ? paramMsg : 'Failed to initiate top-up';

            Alert.alert('Top-Up Failed', displayMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Appbar.Header elevated>
                <Appbar.BackAction onPress={() => router.back()} />
                <Appbar.Content title="Top Up Wallet" />
            </Appbar.Header>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <ScrollView contentContainerStyle={styles.content}>
                    <Surface style={styles.card} elevation={2}>
                        <Text variant="titleMedium" style={styles.headerText}>Enter Top-up Details</Text>

                        <View style={styles.inputContainer}>
                            <TextInput
                                mode="outlined"
                                label="Amount (₹)"
                                value={amount}
                                onChangeText={(text) => {
                                    setAmount(text);
                                    if (parseFloat(text) >= 499) setAmountError('');
                                }}
                                keyboardType="numeric"
                                error={!!amountError}
                                left={<TextInput.Affix text="₹" />}
                                style={styles.input}
                            />
                            <HelperText type="error" visible={!!amountError}>
                                {amountError}
                            </HelperText>
                        </View>

                        <View style={styles.inputContainer}>
                            <TextInput
                                mode="outlined"
                                label="Purpose"
                                placeholder="e.g. Commission, EMI, Recharge"
                                value={purpose}
                                onChangeText={(text) => {
                                    setPurpose(text);
                                    if (text.trim()) setPurposeError('');
                                }}
                                error={!!purposeError}
                                style={styles.input}
                            />
                            <HelperText type="error" visible={!!purposeError}>
                                {purposeError}
                            </HelperText>
                        </View>

                        <View style={styles.infoContainer}>
                            <Text variant="bodySmall" style={styles.infoText}>
                                • Minimum top-up amount is ₹499
                            </Text>
                            <Text variant="bodySmall" style={styles.infoText}>
                                • Secure payment via PayU
                            </Text>
                        </View>

                        <Button
                            mode="contained"
                            onPress={handleProceed}
                            loading={loading}
                            disabled={loading}
                            style={styles.button}
                            contentStyle={styles.buttonContent}
                        >
                            Proceed to Pay
                        </Button>
                    </Surface>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    keyboardView: {
        flex: 1,
    },
    content: {
        padding: 16,
    },
    card: {
        padding: 20,
        borderRadius: 12,
        backgroundColor: 'white',
    },
    headerText: {
        marginBottom: 20,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    inputContainer: {
        marginBottom: 8,
    },
    input: {
        backgroundColor: 'white',
    },
    infoContainer: {
        marginVertical: 16,
        padding: 10,
        backgroundColor: '#e3f2fd',
        borderRadius: 8,
    },
    infoText: {
        color: '#0277bd',
        marginBottom: 4,
    },
    button: {
        marginTop: 8,
        borderRadius: 8,
    },
    buttonContent: {
        paddingVertical: 6,
    },
});
