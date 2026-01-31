import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function WalletFailure() {
    const params = useLocalSearchParams();
    const reason = params.reason || 'Payment was cancelled or timed out.';

    // Animations
    const shakeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Warning Shake Animation
        Animated.sequence([
            Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
        ]).start();
    }, []);

    const handleTryAgain = () => {
        router.back();
    };

    const handleGoBack = () => {
        router.dismissAll();
        router.replace('/Homepage/Homepage_Main');
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>

                {/* Animated Failure Icon */}
                <Animated.View style={[
                    styles.iconContainer,
                    { transform: [{ translateX: shakeAnim }] }
                ]}>
                    <View style={styles.iconCircle}>
                        <Ionicons name="close" size={60} color="#fff" />
                    </View>
                </Animated.View>

                {/* Text Content */}
                <View style={styles.textContainer}>
                    <Text style={styles.title}>Top-Up Failed</Text>
                    <Text style={styles.subtitle}>We couldn’t complete your payment this time.</Text>

                    <View style={styles.reasonContainer}>
                        <Ionicons name="alert-circle-outline" size={20} color="#DC2626" />
                        <Text style={styles.reasonText}>{reason}</Text>
                    </View>
                </View>
            </View>

            {/* Help Section */}
            <View style={styles.helpSection}>
                <Text style={styles.helpText}>
                    If money was deducted from your bank appearing to be debited, it will be automatically refunded within 3–5 business days.
                </Text>
            </View>

            {/* Footer Buttons */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={handleTryAgain}
                    activeOpacity={0.8}
                >
                    <LinearGradient
                        colors={['#DC2626', '#B91C1C']}
                        style={styles.gradientButton}
                    >
                        <Text style={styles.primaryButtonText}>Try Again</Text>
                    </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={handleGoBack}
                >
                    <Text style={styles.secondaryButtonText}>Go Back to Wallet</Text>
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
    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
    },
    iconContainer: {
        marginBottom: 32,
    },
    iconCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#DC2626',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#DC2626',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    textContainer: {
        width: '100%',
        alignItems: 'center',
    },
    title: {
        fontSize: 26,
        fontWeight: '800',
        color: '#0F172A',
        marginBottom: 12,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 24,
    },
    reasonContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF2F2',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#FECACA',
    },
    reasonText: {
        fontSize: 14,
        color: '#B91C1C',
        marginLeft: 8,
        fontWeight: '500',
    },
    helpSection: {
        paddingHorizontal: 32,
        paddingBottom: 24,
    },
    helpText: {
        fontSize: 13,
        color: '#94A3B8',
        textAlign: 'center',
        lineHeight: 20,
    },
    footer: {
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    primaryButton: {
        width: '100%',
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 16,
        shadowColor: '#DC2626',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    gradientButton: {
        paddingVertical: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
    },
    secondaryButton: {
        paddingVertical: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 16,
    },
    secondaryButtonText: {
        color: '#475569',
        fontSize: 16,
        fontWeight: '600',
    },
});
