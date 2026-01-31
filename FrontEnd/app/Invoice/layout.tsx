import React from "react";
import { Stack } from "expo-router";

export default function RootLayout() {
    return (
        <Stack>
            <Stack.Screen name="addItems" />
            <Stack.Screen name="invoice" />
            <Stack.Screen name="duplicateCredit" />
            <Stack.Screen name="customerInvoices" />
        </Stack>
    )
};