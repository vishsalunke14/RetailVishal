import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function KYCOverview() {
    const params = useLocalSearchParams();
    const [aadhaarCompleted, setAadhaarCompleted] = useState(false);

    useEffect(() => {
        if (params.aadhaarSuccess === 'true') {
            setAadhaarCompleted(true);
            // Auto-advance to Bank step after a short pause if desired, 
            // or wait for user to click. For this flow, we unlock it.
        }
    }, [params]);

    const handleStartAadhaar = () => {
        if (!aadhaarCompleted) {
            router.push('/KYC/aadhaar-input');
        }
    };

    const handleStartBank = () => {
        if (aadhaarCompleted) {
            router.push('/KYC/bank-verification');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#c6040a" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Complete KYC Verification</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.content}>
                <Text style={styles.description}>
                    Verify your identity to ensure account security. This process takes just a few minutes.
                </Text>

                {/* Step 1 Indicator: Aadhaar */}
                <TouchableOpacity
                    style={styles.stepCard}
                    onPress={handleStartAadhaar}
                    disabled={aadhaarCompleted}
                >
                    <View style={[styles.stepIcon, aadhaarCompleted ? styles.stepIconSuccess : styles.stepIconActive]}>
                        <Ionicons name={aadhaarCompleted ? "checkmark" : "person"} size={20} color="#fff" />
                    </View>
                    <View style={styles.stepTextContainer}>
                        <Text style={styles.stepTitle}>Aadhaar Verification</Text>
                        <Text style={styles.stepStatus}>
                            {aadhaarCompleted ? 'Completed' : 'Tap to start'}
                        </Text>
                    </View>
                    {aadhaarCompleted ? (
                        <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                    ) : (
                        <Ionicons name="chevron-forward" size={24} color="#c6040a" />
                    )}
                </TouchableOpacity>

                {/* Vertical Connector */}
                <View style={styles.connector} />

                {/* Step 2 Indicator: Bank */}
                <TouchableOpacity
                    style={[styles.stepCard, !aadhaarCompleted && styles.stepCardInactive]}
                    onPress={handleStartBank}
                    disabled={!aadhaarCompleted}
                >
                    <View style={[styles.stepIcon, aadhaarCompleted ? styles.stepIconActive : styles.stepIconInactive]}>
                        <Ionicons name="card" size={20} color="#fff" />
                    </View>
                    <View style={styles.stepTextContainer}>
                        <Text style={[styles.stepTitle, !aadhaarCompleted && styles.textInactive]}>Bank Account</Text>
                        <Text style={styles.stepStatus}>
                            {aadhaarCompleted ? 'Unlocked' : 'Locked'}
                        </Text>
                    </View>
                    {!aadhaarCompleted ? (
                        <Ionicons name="lock-closed" size={20} color="#9CA3AF" />
                    ) : (
                        <Ionicons name="chevron-forward" size={24} color="#c6040a" />
                    )}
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
        padding: 20,
    },
    description: {
        fontSize: 14,
        color: '#64748B',
        marginBottom: 24,
        lineHeight: 20,
    },
    stepCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    stepCardInactive: {
        backgroundColor: '#F1F5F9',
        borderColor: '#E2E8F0',
        elevation: 0,
    },
    stepIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    stepIconActive: {
        backgroundColor: '#c6040a',
    },
    stepIconSuccess: {
        backgroundColor: '#10B981',
    },
    stepIconInactive: {
        backgroundColor: '#CBD5E1',
    },
    stepTextContainer: {
        flex: 1,
    },
    stepTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#c6040a',
    },
    textInactive: {
        color: '#94A3B8',
    },
    stepStatus: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
    },
    connector: {
        width: 2,
        height: 24,
        backgroundColor: '#E2E8F0',
        marginLeft: 36,
    },
});
