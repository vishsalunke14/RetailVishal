import React from 'react';
import { Stack } from 'expo-router';
import { PaperProvider } from 'react-native-paper';
import { AppAlertProvider } from '../components/App_Components/AppAlertProvider';

export type RootStackParamList = {
  '(tabs)': undefined;
  'Authentication': undefined;
  'User_Dashboard': undefined;
  'Homepage/SaleReport/SaleTransactionDetail': { transactionId: number };
  'Inventory/items': undefined;
  'Inventory/add_items': undefined;
  'Inventory/edit_item': { itemId: string } | undefined;
};

import Toast from 'react-native-toast-message';

export default function RootLayout() {
  return (
    <PaperProvider>
      <AppAlertProvider>
        <Stack
          screenOptions={{ headerShown: false }}
          initialRouteName="(tabs)/index"
        >
          {/* Essential top-level routes - (tabs) is now the entry point */}
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="Authentication" />
          <Stack.Screen name="User_Dashboard" />

          {/* Only keep screens with custom presentation options */}
          <Stack.Screen
            name="Inventory/items"
            options={{
              headerShown: false,
              presentation: 'card',
            }}
          />
          <Stack.Screen
            name="Inventory/add_items"
            options={{
              headerShown: false,
              presentation: 'modal',
            }}
          />
          <Stack.Screen
            name="Inventory/edit_item"
            options={{
              headerShown: false,
              presentation: 'modal',
            }}
          />
        </Stack>
        <Toast />
      </AppAlertProvider>
    </PaperProvider>
  );
}