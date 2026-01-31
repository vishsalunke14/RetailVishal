import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useRootNavigationState } from 'expo-router';
import ConfirmPassword from './ConfirmPassword';
import { validatePassword } from './utils/passwordRules';
import { BASE_URL } from '../../config/api';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

export default function ResetPasswordScreen() {
  const { showAlert } = useAppAlert();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const [submitting, setSubmitting] = useState(false);
  const [validating, setValidating] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);

  const resetToken = useMemo(() => (typeof token === 'string' ? token : undefined), [token]);

  // Validate token on mount so users with expired links are redirected immediately
  useEffect(() => {
    if (!rootNavigationState?.key) return; // wait until navigation is ready
    const run = async () => {
      if (!resetToken) {
        setValidating(false);
        return;
      }
      try {
        const res = await fetch(`${BASE_URL}/api/v1/auth/validate-reset-token?token=${encodeURIComponent(resetToken)}`);
        if (res.ok) {
          setTokenValid(true);
        } else if (res.status === 410 || res.status === 400) {
          router.replace('../Authentication/reset-expired');
          return;
        } else {
          const text = await res.text();
          showAlert({
            type: 'error',
            title: 'Invalid Link',
            message: text || 'This reset link is invalid.',
          });
        }
      } catch (e: any) {
        showAlert({
          type: 'error',
          title: 'Error',
          message: e?.message || 'Unable to validate reset link.',
        });
      } finally {
        setValidating(false);
      }
    };
    run();
  }, [rootNavigationState?.key, resetToken]);

  const handleConfirm = async (newPassword: string) => {
    if (!resetToken) {
      showAlert({
        type: 'error',
        title: 'Invalid Link',
        message: 'Reset token is missing or invalid.',
      });
      return;
    }
    
    if (!validatePassword(newPassword)) {
      showAlert({
        type: 'error',
        title: 'Invalid Password',
        message: 'Password must meet all requirements.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${BASE_URL}/api/v1/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, newPassword }),
      });

      const responseData = await res.json().catch(() => ({}));
      
      if (!res.ok) {
        if (res.status === 410 || res.status === 400) {
          // Token expired -> navigate to expired page
          router.replace('../Authentication/reset-expired');
          return;
        }
        throw new Error(responseData.message || `Failed with status ${res.status}`);
      }
      
      // Show success message and then navigate
      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Your password has been reset successfully. You will be redirected to login.',
        primaryLabel: 'OK',
        onPrimaryPress: () => {
          router.replace({
            pathname: '/Authentication/LogIn',
            params: { passwordReset: 'true' }
          });
        },
      });
    } catch (err: any) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: err?.message || 'Unable to reset password.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Avoid rendering before the root navigator is ready on web
  if (!rootNavigationState?.key) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#c6040a" />
          <Text style={styles.loadingText}>Preparing...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!resetToken) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <Text style={styles.title}>Invalid or missing token</Text>
          <Text style={styles.subtitle}>Please use the latest reset link from your email.</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (validating) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#c6040a" />
          <Text style={styles.loadingText}>Validating link...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {submitting && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#c6040a" />
        </View>
      )}
      <ConfirmPassword
        visible={true}
        onClose={() => router.replace({
          pathname: '/Authentication/LogIn',
          params: { fromReset: 'true' }
        })}
        onConfirm={handleConfirm}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F5F5F5',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 10,
    color: '#1a1a1a',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#666',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
});