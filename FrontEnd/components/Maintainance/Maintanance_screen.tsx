import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Dimensions,
    Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

const MaintenanceScreen = () => {
    const bounceAnim = useRef(new Animated.Value(0)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const dotAnim1 = useRef(new Animated.Value(0)).current;
    const dotAnim2 = useRef(new Animated.Value(0)).current;
    const dotAnim3 = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Bounce animation for logo (kept same)
        Animated.loop(
            Animated.sequence([
                Animated.timing(bounceAnim, {
                    toValue: 10,
                    duration: 3000,
                    useNativeDriver: true,
                }),
                Animated.timing(bounceAnim, {
                    toValue: 0,
                    duration: 3000,
                    useNativeDriver: true,
                }),
            ])
        ).start();

        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.1,
                    duration: 3000,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 3000,
                    useNativeDriver: true,
                }),
            ])
        ).start();

        // Dot animation
        const animateDots = () => {
            Animated.stagger(200, [
                Animated.loop(
                    Animated.sequence([
                        Animated.timing(dotAnim1, { toValue: 1, duration: 600, useNativeDriver: true }),
                        Animated.timing(dotAnim1, { toValue: 0, duration: 600, useNativeDriver: true }),
                    ])
                ),
                Animated.loop(
                    Animated.sequence([
                        Animated.timing(dotAnim2, { toValue: 1, duration: 600, useNativeDriver: true }),
                        Animated.timing(dotAnim2, { toValue: 0, duration: 600, useNativeDriver: true }),
                    ])
                ),
                Animated.loop(
                    Animated.sequence([
                        Animated.timing(dotAnim3, { toValue: 1, duration: 600, useNativeDriver: true }),
                        Animated.timing(dotAnim3, { toValue: 0, duration: 600, useNativeDriver: true }),
                    ])
                ),
            ]).start();
        };
        animateDots();
    }, []);

    return (
        <SafeAreaView style={styles.safeArea}>
            <LinearGradient
                colors={['#FFF5F5', '#FFFFFF', '#FEF2F2']}
                style={styles.container}
            >
                <View style={styles.content}>

                    {/* Header Section */}
                    <View style={styles.headerSection}>
                        <Text style={styles.title}>Under Maintenance</Text>
                        <Text style={styles.subtitle}>
                            We're currently performing scheduled maintenance
                        </Text>
                    </View>

                    {/* Logo Animation */}
                    <View style={styles.middleSection}>
                        <View style={styles.iconContainer}>
                            <Animated.View
                                style={[
                                    styles.glowCircle,
                                    { transform: [{ scale: bounceAnim }] },
                                ]}
                            />
                            <Animated.View
                                style={[
                                    styles.iconCircle,
                                    { transform: [{ translateY: pulseAnim }] },
                                ]}
                            >
                                <Image
                                    source={require('../../assets/Retail_Billing.jpg')}
                                    style={styles.logo}
                                />
                            </Animated.View>
                        </View>

                        {/* Info Card */}
                        <View style={styles.card}>
                            <Ionicons name="alert-circle" size={26} color="#B91C1C" style={styles.alertIcon} />
                            <View style={styles.cardContent}>
                                <Text style={styles.cardText}>
                                    Our system is temporarily unavailable while we make improvements to serve you better.
                                </Text>
                                <Text style={styles.cardSubtext}>
                                    We apologize for any inconvenience. Please check back shortly.
                                </Text>
                            </View>
                        </View>

                        {/* Status Indicator */}
                        <View style={styles.statusContainer}>
                            <View style={styles.dotsContainer}>
                                <Animated.View style={[styles.dot, { opacity: dotAnim1 }]} />
                                <Animated.View style={[styles.dot, { opacity: dotAnim2 }]} />
                                <Animated.View style={[styles.dot, { opacity: dotAnim3 }]} />
                            </View>
                            <Text style={styles.statusText}>Working on it</Text>
                        </View>
                    </View>

                    {/* Footer */}
                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Expected completion time: Shortly</Text>
                        <Text style={styles.footerSubtext}>Need urgent assistance? Contact support</Text>
                    </View>
                </View>
            </LinearGradient>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#FFF5F5',
    },
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        flex: 1,
        width: width * 0.9,
        maxWidth: 500,
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 40,
    },
    headerSection: {
        alignItems: 'center',
        marginTop: 30,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#1F2937',
        textAlign: 'center',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#4B5563',
        textAlign: 'center',
        paddingHorizontal: 16,
    },
    middleSection: {
        alignItems: 'center',
        width: '100%',
    },
    iconContainer: {
        marginBottom: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    glowCircle: {
        position: 'absolute',
        width: 160,
        height: 160,
        borderRadius: 80,
        backgroundColor: '#FCA5A5',
        opacity: 0.25,
    },
    iconCircle: {
        width: 120,
        height: 120,
        borderRadius: 80,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 8,
    },
    logo: {
        width: 110,
        height: 110,
        resizeMode: 'cover',
        borderRadius: 70,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 24,
        width: '100%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
        alignItems: 'center',
        marginBottom: 24,
    },
    alertIcon: {
        marginBottom: 12,
    },
    cardContent: {
        alignItems: 'center',
    },
    cardText: {
        fontSize: 15,
        color: '#374151',
        textAlign: 'center',
        marginBottom: 10,
        lineHeight: 22,
    },
    cardSubtext: {
        fontSize: 13,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 20,
    },
    statusContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
    },
    dotsContainer: {
        flexDirection: 'row',
        marginRight: 8,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#B91C1C',
        marginHorizontal: 2,
    },
    statusText: {
        fontSize: 14,
        color: '#6B7280',
    },
    footer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    footerText: {
        fontSize: 13,
        color: '#6B7280',
        marginBottom: 4,
    },
    footerSubtext: {
        fontSize: 13,
        color: '#9CA3AF',
    },
});

export default MaintenanceScreen;
