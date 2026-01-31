import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button, Surface } from 'react-native-paper';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function FailureScreen() {
    const router = useRouter();

    const handleRetry = () => {
        // Go back to Topup screen
        // We want to pop the Failure screen and PayU screen, returning to Topup
        // Since we are in a stack, we can try navigating back to topup explicitly or pop
        router.dismissAll();
        router.push('/BusinessWallet/topup');
    };

    const handleCancel = () => {
        router.dismissAll();
        router.replace('/(tabs)');
    };

    return (
        <View style={styles.container}>
            <Surface style={styles.card} elevation={2}>
                <Ionicons name="alert-circle" size={80} color="#F44336" style={styles.icon} />

                <Text variant="headlineSmall" style={styles.title}>Payment Failed</Text>
                <Text variant="bodyMedium" style={styles.message}>
                    We couldn't process your payment. Please try again.
                </Text>

                <Button
                    mode="contained"
                    onPress={handleRetry}
                    style={styles.button}
                    buttonColor="#F44336"
                >
                    Retry Payment
                </Button>

                <Button
                    mode="text"
                    onPress={handleCancel}
                    style={styles.secondaryButton}
                    textColor="#666"
                >
                    Cancel
                </Button>
            </Surface>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        justifyContent: 'center',
        padding: 20,
    },
    card: {
        padding: 30,
        borderRadius: 16,
        alignItems: 'center',
        backgroundColor: 'white',
    },
    icon: {
        marginBottom: 20,
    },
    title: {
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#333',
    },
    message: {
        textAlign: 'center',
        color: '#666',
        marginBottom: 30,
    },
    button: {
        width: '100%',
        borderRadius: 8,
        marginBottom: 10,
    },
    secondaryButton: {
        width: '100%',
    },
});
