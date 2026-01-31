import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';
import { sendAadhaarOtp } from '@/services/kycService';

export default function KYCAadhaarInput() {
    const { showAlert } = useAppAlert();
    const [aadhaarNumber, setAadhaarNumber] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSendOTP = async () => {
        if (aadhaarNumber.length < 12) {
            showAlert({
                type: 'error',
                title: 'Invalid Number',
                message: 'Please enter a valid 12-digit Aadhaar number.',
            });
            return;
        }

        setLoading(true);
        try {
            const response = await sendAadhaarOtp(aadhaarNumber);
            setLoading(false);

            if (response.otpSent) {
                showAlert({
                    type: 'success',
                    title: 'OTP Sent',
                    message: 'OTP has been sent to your mobile number.',
                });
                router.push({
                    pathname: '/KYC/aadhaar-otp',
                    params: {
                        requestId: response.requestId,
                        aadhaarNumber: aadhaarNumber
                    }
                });
            } else {
                showAlert({
                    type: 'error',
                    title: 'Failed',
                    message: 'Could not send OTP. Please try again.',
                });
            }
        } catch (error: any) {
            setLoading(false);
            showAlert({
                type: 'error',
                title: 'Error',
                message: error.message || 'Failed to send OTP. Please try again.',
            });
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#c6040a" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Step 1: Aadhaar</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.content}>
                <Text style={styles.description}>Verify your identity using your Aadhaar number</Text>

                <Text style={styles.label}>Aadhaar Number</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Enter 12-digit Aadhaar Number"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    maxLength={12}
                    value={aadhaarNumber}
                    onChangeText={setAadhaarNumber}
                />

                <TouchableOpacity
                    style={styles.buttonContainer}
                    onPress={handleSendOTP}
                    disabled={loading}
                >
                    <LinearGradient colors={['#c6040a', '#f04f54']} style={styles.button}>
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Send OTP to Registered Mobile</Text>
                        )}
                    </LinearGradient>
                </TouchableOpacity>
            </View>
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
        marginBottom: 32,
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
        marginBottom: 24,
    },
    buttonContainer: {
        width: '100%',
        borderRadius: 12,
        overflow: 'hidden',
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
});
