import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import AuthHeader from './components/AuthHeader';
import AuthPrimaryButton from './components/AuthPrimaryButton';

export default function ResetExpired() {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <AuthHeader title="Reset Link Expired" onBack={() => router.replace('../Authentication/LogIn')} />
      <View style={styles.content}>
        <Text style={styles.title}>Reset Link Expired</Text>
        <Text style={styles.subtitle}>
          Your password reset link has expired. For security reasons, reset links are valid for only 1 minute.
        </Text>
        <AuthPrimaryButton
          label="Back to Login"
          onPress={() => router.replace('../Authentication/LogIn')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#c6040a',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    shadowColor: '#c6040a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});