import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { Text, Button, Appbar, Surface } from 'react-native-paper';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function SuccessScreen() {
    const router = useRouter();

    const handleDone = () => {
        // Navigate back to the main wallet screen or dashboard
        // Assuming /BusinessWallet/wallet is the main wallet page or similar
        // For now, going back two steps (Topup -> PayU -> Success) to return to entry point
        router.dismissAll();
        router.replace('/(tabs)');
    };

    return (
        <View style={styles.container}>
            <Surface style={styles.card} elevation={2}>
                <Ionicons name="checkmark-circle" size={80} color="#4CAF50" style={styles.icon} />

                <Text variant="headlineSmall" style={styles.title}>Payment Successful!</Text>
                <Text variant="bodyMedium" style={styles.message}>
                    Your wallet top-up has been processed successfully.
                </Text>

                <Button
                    mode="contained"
                    onPress={handleDone}
                    style={styles.button}
                >
                    Go to Dashboard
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
    },
});
