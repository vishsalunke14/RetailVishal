import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

import { verifyBank } from '@/services/kycService';

export default function KYCBankVerification() {
    const { showAlert } = useAppAlert();
    const [accountName, setAccountName] = useState('');
    const [bankName, setBankName] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [ifsc, setIfsc] = useState('');

    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleVerifyBank = async () => {
        if (!accountName || !bankName || !accountNumber || !ifsc) {
            showAlert({
                type: 'error',
                title: 'Missing Details',
                message: 'Please fill in required bank details.',
            });
            return;
        }

        setLoading(true);
        try {
            await verifyBank(accountNumber, ifsc);
            setLoading(false);
            setSuccess(true);

            // Auto-advance
            setTimeout(() => {
                router.push('/KYC/completion');
            }, 1500);
        } catch (error: any) {
            setLoading(false);
            showAlert({
                type: 'error',
                title: 'Verification Failed',
                message: error.message || 'Bank verification failed. Please check details.',
            });
        }
    };

    if (success) {
        return (
            <SafeAreaView style={styles.centerContainer}>
                <View style={styles.successCircle}>
                    <Ionicons name="checkmark" size={50} color="#fff" />
                </View>
                <Text style={styles.successTitle}>Bank Account Verified Successfully</Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#c6040a" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Step 2: Bank Details</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <Text style={styles.description}>Verify your bank account details</Text>

                <Text style={styles.label}>Account Holder Name</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Name as per Bank"
                    placeholderTextColor="#94A3B8"
                    value={accountName}
                    onChangeText={setAccountName}
                />

                <Text style={styles.label}>Bank Name</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Bank Name"
                    placeholderTextColor="#94A3B8"
                    value={bankName}
                    onChangeText={setBankName}
                />

                <Text style={styles.label}>Account Number</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Account Number"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={accountNumber}
                    onChangeText={setAccountNumber}
                />

                <Text style={styles.label}>IFSC Code</Text>
                <TextInput
                    style={styles.input}
                    placeholder="IFSC Code"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="characters"
                    value={ifsc}
                    onChangeText={setIfsc}
                />

                <TouchableOpacity
                    style={styles.buttonContainer}
                    onPress={handleVerifyBank}
                    disabled={loading}
                >
                    <LinearGradient colors={['#c6040a', '#f04f54']} style={styles.button}>
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Verify Bank Account</Text>
                        )}
                    </LinearGradient>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    centerContainer: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#0F172A',
    },
    backButton: {
        padding: 8,
    },
    content: {
        padding: 24,
    },
    description: {
        fontSize: 14,
        color: '#64748B',
        marginBottom: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: '#334155',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: '#0F172A',
        marginBottom: 20,
    },
    buttonContainer: {
        borderRadius: 12,
        overflow: 'hidden',
        marginTop: 10,
        marginBottom: 40,
    },
    button: {
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    successCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#10B981',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    successTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#0F172A',
        textAlign: 'center',
    },
});
