import { Stack } from 'expo-router';
import React from 'react';

export default function BusinessWalletLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen
                name="topup"
                options={{
                    headerShown: false,
                    presentation: 'card'
                }}
            />
            <Stack.Screen
                name="payu"
                options={{
                    headerShown: false,
                    gestureEnabled: false // Prevent swiping back during payment
                }}
            />
            <Stack.Screen
                name="success"
                options={{
                    headerShown: false,
                    gestureEnabled: false // Prevent going back to payment
                }}
            />
            <Stack.Screen
                name="failure"
                options={{
                    headerShown: false,
                    gestureEnabled: false
                }}
            />
        </Stack>
    );
}
