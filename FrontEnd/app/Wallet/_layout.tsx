import { Stack } from 'expo-router';

export default function WalletLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="top-up" />
      <Stack.Screen name="payu" />
      <Stack.Screen name="success" />
      <Stack.Screen name="failure" />
    </Stack>
  );
}
