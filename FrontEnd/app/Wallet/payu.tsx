import React, { useRef, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert, SafeAreaView } from 'react-native';
import { WebView } from 'react-native-webview';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const PAYU_ACTION = 'https://test.payu.in/_payment';

function getQueryParam(url: string, key: string): string | null {
  try {
    const u = new URL(url);
    return u.searchParams.get(key) || null;
  } catch {
    return null;
  }
}

function normalizeForForm(p: unknown): Record<string, string> {
  const r = (p as any)?.payuParams ?? (p as any)?.data ?? (p as any) ?? {};
  return {
    key: r.key ?? '',
    txnid: r.txnId ?? r.txnid ?? '',
    amount: String(r.amount ?? '0'),
    productinfo: r.productInfo ?? r.productinfo ?? 'WALLET_TOPUP',
    firstname: r.firstname ?? '',
    email: r.email ?? '',
    udf1: r.udf1 ?? '',
    surl: r.surl ?? '',
    furl: r.furl ?? '',
    hash: r.hash ?? '',
  };
}

function buildPayUFormHtml(actionUrl: string, params: Record<string, string>): string {
  const fields = ['key', 'txnid', 'amount', 'productinfo', 'firstname', 'email', 'udf1', 'surl', 'furl', 'hash'];
  const inputs = fields
    .map((n) => {
      const v = String(params[n] ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      return `<input type="hidden" name="${n}" value="${v}" />`;
    })
    .join('\n');
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Redirecting to PayU</title></head><body onload="document.forms[0].submit()"><form method="post" action="${actionUrl}">${inputs}</form><p style="text-align:center;margin-top:20px;color:#666;">Redirecting to PayU…</p></body></html>`;
}

export default function PayUScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ paymentData?: string; amount?: string; purpose?: string; currentBalance?: string }>();
  const [isLoading, setIsLoading] = useState(true);
  const handledRef = useRef(false);

  const { paymentData, amount = '0', purpose = '', currentBalance = '0' } = params;

  const { html, formParams, error } = useMemo(() => {
    try {
      if (!paymentData || typeof paymentData !== 'string') return { html: '', formParams: null, error: 'Missing payment data' };
      const parsed = JSON.parse(paymentData);
      const formParams = normalizeForForm(parsed);
      const action = typeof (parsed as any)?.paymentUrl === 'string' && (parsed as any).paymentUrl.startsWith('http')
        ? (parsed as any).paymentUrl
        : PAYU_ACTION;
      return { html: buildPayUFormHtml(action, formParams), formParams, error: null };
    } catch {
      return { html: '', formParams: null, error: 'Invalid payment parameters' };
    }
  }, [paymentData]);

  const handleNavigationStateChange = (navState: { url?: string }) => {
    if (handledRef.current) return;
    const url = navState?.url ?? '';
    if (!url) return;

    if (url.includes('/payu/success') || (formParams && url === formParams.surl)) {
      handledRef.current = true;
      const amt = formParams?.amount ?? amount;
      const updated = String(Number(currentBalance) + Number(amt));
      router.replace({ pathname: '/Wallet/success', params: { amount: amt, purpose, updatedBalance: updated } });
      return;
    }
    if (url.includes('/payu/failure') || (formParams && url === formParams.furl)) {
      handledRef.current = true;
      const reason = getQueryParam(url, 'error_Message') || getQueryParam(url, 'error_message') || 'Payment was not completed.';
      router.replace({ pathname: '/Wallet/failure', params: { reason } });
    }
  };

  if (error || !formParams) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={48} color="#DC2626" />
          <Text style={styles.errorTitle}>Invalid payment data</Text>
          <Text style={styles.errorSub}>{error || 'Could not load payment.'}</Text>
          <Text style={styles.link} onPress={() => router.back()}>Go back</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="arrow-back" size={24} color="#1E293B" onPress={() => {
          Alert.alert('Cancel payment?', 'Are you sure you want to leave? Your payment will not be completed.', [
            { text: 'No', style: 'cancel' },
            { text: 'Yes', style: 'destructive', onPress: () => router.back() },
          ]);
        }} />
        <Text style={styles.headerTitle}>Secure payment — PayU</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={styles.webWrap}>
        <WebView
          source={{ html }}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          onLoadStart={() => setIsLoading(true)}
          onLoadEnd={() => setIsLoading(false)}
          onNavigationStateChange={handleNavigationStateChange}
          style={styles.webview}
        />
        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#c6040a" />
            <Text style={styles.loadingText}>Redirecting to PayU…</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  errorTitle: { fontSize: 18, fontWeight: '600', color: '#0F172A', marginTop: 16 },
  errorSub: { fontSize: 14, color: '#64748B', marginTop: 8, textAlign: 'center' },
  link: { marginTop: 24, fontSize: 16, color: '#c6040a', fontWeight: '600' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#0F172A' },
  webWrap: { flex: 1, position: 'relative' },
  webview: { flex: 1, backgroundColor: '#fff' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.95)', justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  loadingText: { marginTop: 12, fontSize: 14, color: '#64748B' },
});
