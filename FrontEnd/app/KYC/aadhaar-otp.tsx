import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';
import { verifyAadhaarOtp } from '@/services/kycService';

export default function KYCAadhaarOTP() {
    const { showAlert } = useAppAlert();
    const params = useLocalSearchParams();
    const requestId = params.requestId as string;
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleVerifyOTP = async () => {
        if (otp.length < 6) {
            showAlert({
                type: 'error',
                title: 'Invalid OTP',
                message: 'Please enter the 6-digit OTP.',
            });
            return;
        }

        if (!requestId) {
            showAlert({
                type: 'error',
                title: 'Error',
                message: 'Session expired or invalid. Please try again.',
            });
            return;
        }

        setLoading(true);
        try {
            await verifyAadhaarOtp(requestId, otp);
            setLoading(false);
            setSuccess(true);

            // Auto-advance after showing success
            setTimeout(() => {
                // Navigate back to overview with success flag
                router.push({
                    pathname: '/KYC/overview',
                    params: { aadhaarSuccess: 'true' }
                });
            }, 1500);
        } catch (error: any) {
            setLoading(false);
            showAlert({
                type: 'error',
                title: 'Verification Failed',
                message: error.message || 'Invalid OTP. Please try again.',
            });
        }
    };

    if (success) {
        return (
            <SafeAreaView style={styles.centerContainer}>
                <View style={styles.successCircle}>
                    <Ionicons name="checkmark" size={50} color="#fff" />
                </View>
                <Text style={styles.successTitle}>Aadhaar Verified Successfully</Text>
            </SafeAreaView>
        );
    }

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
                <View style={styles.infoBanner}>
                    <Ionicons name="information-circle" size={20} color="#c6040a" />
                    <Text style={styles.infoText}>OTP sent to your registered mobile number</Text>
                </View>

                <Text style={styles.label}>Enter OTP</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    maxLength={6}
                    value={otp}
                    onChangeText={setOtp}
                />

                <View style={styles.rowButtons}>
                    <TouchableOpacity style={styles.textButton} onPress={() => router.back()}>
                        <Text style={styles.textButtonLabel}>Change Number</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.buttonContainer, { flex: 1 }]}
                        onPress={handleVerifyOTP}
                        disabled={loading}
                    >
                        <LinearGradient colors={['#c6040a', '#f04f54']} style={styles.button}>
                            {loading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.buttonText}>Verify OTP</Text>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </View>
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
    infoBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#DBEAFE',
        padding: 12,
        borderRadius: 8,
        marginBottom: 24,
    },
    infoText: {
        marginLeft: 10,
        color: '#1e40af',
        fontSize: 14,
        flex: 1,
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
    rowButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
    },
    textButton: {
        marginRight: 16,
        padding: 10,
    },
    textButtonLabel: {
        color: '#64748B',
        fontSize: 14,
        fontWeight: '500',
        textDecorationLine: 'underline',
    },
    buttonContainer: {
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
