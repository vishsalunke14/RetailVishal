import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Footer from '../../../components/App_Components/Footer';

const { width } = Dimensions.get('window');

const CreditWalletLanding = () => {
    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Credit Wallet</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                <View style={styles.heroSection}>
                    <Ionicons name="wallet" size={60} color="#c6040a" />
                    <Text style={styles.heroTitle}>Manage Your Credit</Text>
                    <Text style={styles.heroSubtitle}>Quick loans and easy tracking for your business needs.</Text>
                </View>

                <View style={styles.menuContainer}>
                    {/* Request Loan Button */}
                    <TouchableOpacity
                        style={styles.menuCard}
                        onPress={() => router.push('/Loan/request')}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={['#fff', '#fff']}
                            style={styles.menuCardGradient}
                        >
                            <View style={styles.iconCircle}>
                                <Ionicons name="cash" size={32} color="#c6040a" />
                            </View>
                            <View style={styles.textContainer}>
                                <Text style={styles.menuTitle}>Request Loan</Text>
                                <Text style={styles.menuDescription}>Apply for a new credit line instantly</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={24} color="#ccc" />
                        </LinearGradient>
                    </TouchableOpacity>

                    {/* Applied Loans Button */}
                    <TouchableOpacity
                        style={styles.menuCard}
                        onPress={() => router.push('/Loan/applied')}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={['#fff', '#fff']}
                            style={styles.menuCardGradient}
                        >
                            <View style={[styles.iconCircle, { backgroundColor: '#E8F5E9' }]}>
                                <Ionicons name="document-text" size={32} color="#4CAF50" />
                            </View>
                            <View style={styles.textContainer}>
                                <Text style={styles.menuTitle}>Applied Loans</Text>
                                <Text style={styles.menuDescription}>Track status of your applications</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={24} color="#ccc" />
                        </LinearGradient>
                    </TouchableOpacity>
                </View>

                {/* Footer Note */}
                <View style={styles.footerNoteContainer}>
                    <Text style={styles.footerNoteText}>
                        Loan approval is subject to verification and internal policies. Approval timelines may vary.
                    </Text>
                    <Text style={[styles.footerNoteText, { marginTop: 8 }]}>
                        लोन की स्वीकृति सत्यापन और आंतरिक नीतियों के अधीन है। स्वीकृति में लगने वाला समय बदल सकता है।
                    </Text>
                </View>

            </ScrollView>
            <Footer />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F7FA',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#E0E0E0',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#000',
    },
    backButton: {
        padding: 4,
    },
    content: {
        padding: 20,
        paddingBottom: 100,
    },
    heroSection: {
        alignItems: 'center',
        marginBottom: 40,
        marginTop: 20,
    },
    heroTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#333',
        marginTop: 16,
        marginBottom: 8,
    },
    heroSubtitle: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        paddingHorizontal: 40,
    },
    menuContainer: {
        gap: 16,
        marginBottom: 40,
    },
    menuCard: {
        borderRadius: 16,
        backgroundColor: '#fff',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 3,
        overflow: 'hidden',
    },
    menuCardGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
    },
    iconCircle: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#FFF0F0',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    textContainer: {
        flex: 1,
    },
    menuTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginBottom: 4,
    },
    menuDescription: {
        fontSize: 13,
        color: '#666',
    },
    footerNoteContainer: {
        padding: 20,
        backgroundColor: '#F0F2F5',
        borderRadius: 12,
        marginTop: 'auto',
    },
    footerNoteText: {
        fontSize: 12,
        color: '#888',
        textAlign: 'center',
        lineHeight: 18,
    },
});

export default CreditWalletLanding;
