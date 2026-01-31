import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, BackHandler, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Svg, Circle, Path } from 'react-native-svg';
import Animated, {
    useSharedValue,
    useAnimatedProps,
    withTiming,
    withDelay,
    withSequence,
    withSpring,
    Easing,
    runOnJS
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');

// Animated Components
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

// Animation Constants
const CIRCLE_LENGTH = 1000; // Approximate circumference for r=40 (2*PI*40 ≈ 251). Let's use a large value to be safe or calculate exact.
const R = 40;
const CIRCUMFERENCE = 2 * Math.PI * R;
const TICK_LENGTH = 100;

export default function WalletSuccess() {
    const params = useLocalSearchParams();
    const amount = params.amount || '0';
    const updatedBalance = params.updatedBalance || '0';
    const purpose = (params.purpose as string) || 'Top-up';

    // Animation Values
    const circleProgress = useSharedValue(0);
    const tickProgress = useSharedValue(0);
    const scale = useSharedValue(0);
    const contentOpacity = useSharedValue(0);

    useEffect(() => {
        // Prevent back button
        const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
            handleGoToWallet();
            return true;
        });

        // Trigger Haptic Feedback
        const triggerSuccessHaptic = () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        };

        // Start Animation Sequence
        // 1. Scale up the container slightly (already at 0, goes to 1)
        scale.value = withSpring(1, { damping: 12 });

        // 2. Draw Circle
        circleProgress.value = withTiming(1, {
            duration: 600,
            easing: Easing.bezier(0.25, 0.1, 0.25, 1)
        });

        // 3. Draw Tick (delayed)
        tickProgress.value = withDelay(500, withTiming(1, {
            duration: 400,
            easing: Easing.bezier(0.25, 0.1, 0.25, 1) // Google Pay-ish curve
        }, (finished) => {
            if (finished) runOnJS(triggerSuccessHaptic)();
        }));

        // 4. Fade in content
        contentOpacity.value = withDelay(800, withTiming(1, { duration: 500 }));

        return () => backHandler.remove();
    }, []);

    const animatedCircleProps = useAnimatedProps(() => ({
        strokeDashoffset: CIRCUMFERENCE * (1 - circleProgress.value),
    }));

    const animatedTickProps = useAnimatedProps(() => ({
        strokeDashoffset: TICK_LENGTH * (1 - tickProgress.value),
    }));

    const animatedContentStyle = useAnimatedProps(() => ({
        opacity: contentOpacity.value,
        transform: [{ translateY: withTiming(contentOpacity.value === 1 ? 0 : 20) }]
    }));

    const handleGoToWallet = () => {
        router.replace({
            pathname: '/Wallet/top-up',
            params: { currentBalance: updatedBalance }
        });
    };

    const transactionId = `TXN${Math.floor(Math.random() * 1000000000)}`;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>

                {/* Animation Section */}
                <Animated.View style={[styles.animationContainer, { transform: [{ scale }] }]}>
                    <Svg width={120} height={120} viewBox="0 0 100 100">
                        {/* Circle Background (Optional light track) */}
                        {/* <Circle cx="50" cy="50" r={R} stroke="#E2E8F0" strokeWidth="4" /> */}

                        {/* Animated Circle */}
                        <AnimatedCircle
                            cx="50"
                            cy="50"
                            r={R}
                            stroke="#22C55E" // Success green
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeDasharray={CIRCUMFERENCE}
                            animatedProps={animatedCircleProps}
                            rotation="-90"
                            origin="50, 50"
                            fill="transparent"
                        />

                        {/* Animated Tick */}
                        <AnimatedPath
                            d="M30 50 L45 65 L70 35"
                            stroke="#22C55E"
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeDasharray={TICK_LENGTH}
                            animatedProps={animatedTickProps}
                            fill="transparent"
                        />
                    </Svg>
                </Animated.View>

                {/* Text & Details */}
                <Animated.View style={[styles.detailsContainer, animatedContentStyle]}>
                    <Text style={styles.title}>Payment Successful</Text>
                    <Text style={styles.subtitle}>
                        ₹{parseInt(amount.toString()).toLocaleString('en-IN')} has been added to your Business Wallet
                    </Text>

                    <Text style={styles.mutedText}>Transaction completed successfully</Text>

                    {/* Summary Card */}
                    <View style={styles.card}>
                        <View style={styles.cardRow}>
                            <Text style={styles.cardLabel}>Amount</Text>
                            <Text style={styles.cardValue}>₹{parseInt(amount.toString()).toLocaleString('en-IN')}</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.cardRow}>
                            <Text style={styles.cardLabel}>Purpose</Text>
                            <Text style={styles.cardValue}>{purpose}</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.cardRow}>
                            <Text style={styles.cardLabel}>Wallet Type</Text>
                            <Text style={styles.cardValue}>Business Wallet</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.cardRow}>
                            <Text style={styles.cardLabel}>Transaction ID</Text>
                            <Text style={styles.cardValueSmall}>{transactionId}</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.cardRow}>
                            <Text style={styles.cardLabel}>Date & Time</Text>
                            <Text style={styles.cardValueSmall}>{new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</Text>
                        </View>
                    </View>
                </Animated.View>
            </View>

            {/* Footer Buttons */}
            <Animated.View style={[styles.footer, animatedContentStyle]}>
                <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={handleGoToWallet}
                    activeOpacity={0.8}
                >
                    <Text style={styles.primaryButtonText}>Go to Business Wallet</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => { /* Placeholder logic */ }}
                    activeOpacity={0.6}
                >
                    <Text style={styles.secondaryButtonText}>View Transaction History</Text>
                </TouchableOpacity>
            </Animated.View>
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
        paddingTop: 80,
        paddingHorizontal: 24,
    },
    animationContainer: {
        width: 120,
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30,
    },
    detailsContainer: {
        width: '100%',
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#0F172A',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#334155',
        textAlign: 'center',
        marginBottom: 8,
        lineHeight: 22,
    },
    mutedText: {
        fontSize: 14,
        color: '#94A3B8',
        marginBottom: 30,
    },
    card: {
        width: '100%',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    cardRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
    },
    cardLabel: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '500',
    },
    cardValue: {
        fontSize: 15,
        color: '#0F172A',
        fontWeight: '600',
    },
    cardValueSmall: {
        fontSize: 13,
        color: '#334155',
        fontWeight: '500',
    },
    divider: {
        height: 1,
        backgroundColor: '#F1F5F9',
        width: '100%',
    },
    footer: {
        paddingHorizontal: 24,
        paddingBottom: 40,
        width: '100%',
    },
    primaryButton: {
        backgroundColor: '#22C55E', // Success Green
        width: '100%',
        paddingVertical: 16,
        borderRadius: 14,
        alignItems: 'center',
        marginBottom: 16,
        shadowColor: '#22C55E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 4,
    },
    primaryButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        letterSpacing: 0.5,
    },
    secondaryButton: {
        width: '100%',
        paddingVertical: 14,
        alignItems: 'center',
    },
    secondaryButtonText: {
        color: '#64748B',
        fontSize: 15,
        fontWeight: '600',
    },
});
