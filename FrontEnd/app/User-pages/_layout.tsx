
import React from 'react';
import { Stack } from 'expo-router';

export default function UserDashboardLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Transaction" />
      <Stack.Screen name="Profile" />
      <Stack.Screen name="AdminPage" />
      <Stack.Screen name="CreditWallet" />
      <Stack.Screen name="HomePage" />
      <Stack.Screen name="Dashboard" />
      <Stack.Screen name="AllSales" />
      <Stack.Screen name="Wallet" />
    </Stack>
  );
}