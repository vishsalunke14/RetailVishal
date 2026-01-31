import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { submitFinalKyc } from '@/services/kycService';

export default function KYCCompletion() {
    const [verifying, setVerifying] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        confirmKycStatus();
    }, []);

    const confirmKycStatus = async () => {
        try {
            await submitFinalKyc();
            setVerifying(false);
        } catch (err: any) {
            console.error('Final KYC submit error:', err);
            // Even if it fails (e.g. already verified), we usually show success or handle error
            // For now, if "already verified", it's fine.
            setError(err.message || 'Verification confirmation failed');
            setVerifying(false);
        }
    };

    const handleFinish = () => {
        // Navigate specifically to Homepage or Dashboard
        router.replace('/Homepage/Homepage_Main');
    };

    return (
        <SafeAreaView style={styles.centerContainer}>
            <View style={styles.card}>
                {verifying ? (
                    <View style={{ alignItems: 'center', padding: 20 }}>
                        <ActivityIndicator size="large" color="#c6040a" />
                        <Text style={[styles.subtitle, { marginTop: 20 }]}>Finalizing Verification...</Text>
                    </View>
                ) : (
                    <>
                        <View style={error ? styles.errorCircle : styles.successCircle}>
                            <Ionicons name={error ? "alert" : "checkmark-done"} size={48} color="#fff" />
                        </View>

                        <Text style={styles.title}>{error ? 'Verification Issue' : 'KYC Completed'}</Text>
                        <Text style={styles.subtitle}>
                            {error ? `Status update failed: ${error}` : 'Your KYC has been successfully completed.'}
                        </Text>

                        {!error && (
                            <View style={styles.summaryList}>
                                <View style={styles.summaryItem}>
                                    <Text style={styles.summaryText}>Aadhaar</Text>
                                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                                </View>
                                <View style={styles.summaryItem}>
                                    <Text style={styles.summaryText}>Bank Account</Text>
                                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                                </View>
                            </View>
                        )}

                        <TouchableOpacity style={styles.buttonContainer} onPress={handleFinish}>
                            <LinearGradient colors={['#c6040a', '#f04f54']} style={styles.button}>
                                <Text style={styles.buttonText}>Go to Dashboard</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    centerContainer: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 32,
        width: '100%',
        alignItems: 'center',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
        elevation: 4,
    },
    successCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#10B981',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    errorCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#EF4444',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#0F172A',
        marginBottom: 8,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 15,
        color: '#64748B',
        textAlign: 'center',
        marginBottom: 40,
    },
    summaryList: {
        width: '100%',
        marginBottom: 32,
    },
    summaryItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    summaryText: {
        fontSize: 16,
        color: '#334155',
        fontWeight: '500',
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
