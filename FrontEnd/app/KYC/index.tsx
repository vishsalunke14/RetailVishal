import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function KYCEntry() {
    const handleStart = () => {
        router.push('/KYC/overview');
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.card}>
                <LinearGradient
                    colors={['#c6040a', '#f04f54']}
                    style={styles.iconCircle}
                >
                    <Ionicons name="shield-checkmark" size={48} color="#fff" />
                </LinearGradient>

                <Text style={styles.title}>KYC Required</Text>
                <Text style={styles.subtitle}>
                    Complete your KYC to access and use subscription benefits.
                </Text>

                <TouchableOpacity style={styles.buttonContainer} onPress={handleStart}>
                    <LinearGradient
                        colors={['#c6040a', '#f04f54']}
                        style={styles.button}
                    >
                        <Text style={styles.buttonText}>Complete KYC</Text>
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
    iconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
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
        marginBottom: 32,
        lineHeight: 22,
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
