import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { listInvoices, getInvoice, type InvoiceResponseDTO } from '@/services/invoice';
import LoadingSpinner from '../../components/App_Components/LoadingSpinner';

export default function CustomerInvoicesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ customerId: string; customerName?: string }>();
  const customerId = params.customerId ? Number(params.customerId) : 0;
  const customerName = params.customerName;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<InvoiceResponseDTO[]>([]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await listInvoices({ customerId, size: 100 });
        const content: InvoiceResponseDTO[] = Array.isArray(data?.content)
          ? data.content
          : Array.isArray(data)
          ? data
          : [];
        if (mounted) setInvoices(content);
      } catch (e: any) {
        if (mounted) setError(e?.response?.data?.message || e?.message || 'Failed to load invoices');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [customerId]);

  const openInvoice = async (id: number) => {
    try {
      const detailed = await getInvoice(id);
      router.push({ pathname: '/Invoice/invoice', params: { invoice: JSON.stringify(detailed) } });
    } catch (e) {}
  };

  return (
    <View style={styles.screen}>
      {/* Header */}
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        <View style={styles.header}>
          <Text style={styles.title}>{customerName ? `${customerName}'s Invoices` : 'Customer Invoices'}</Text>
        </View>
      </SafeAreaView>

      {loading && (
        <View style={styles.center}>
          <LoadingSpinner size={100} />
          <Text style={styles.hint}>Loading...</Text>
        </View>
      )}
      {!!error && !loading && (
        <View style={styles.center}><Text style={styles.error}>{error}</Text></View>
      )}
      {!loading && !error && (
        <FlatList
          data={invoices}
          keyExtractor={(it) => String(it.id)}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 16 }}
          ListEmptyComponent={<Text style={styles.hint}>No invoices found.</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => openInvoice(item.id)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.invNo}>#{item.invoiceNumber}</Text>
                <Text style={styles.meta}>{item.status} • {item.invoiceDate}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.amount}>₹ {Number(item.grandTotal || 0).toFixed(2)}</Text>
                <Text style={[styles.meta, { color: '#c6040a' }]}>Due: ₹ {Number(item.remainingAmount || 0).toFixed(2)}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F5F5' },
  headerSafeArea: {
    backgroundColor: '#fff',
  },
  header: { 
    paddingVertical: 12,
    paddingHorizontal: 16, 
    backgroundColor: '#fff', 
    borderBottomWidth: 1, 
    borderBottomColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  title: { fontSize: 18, fontWeight: '600', color: '#000' },
  center: { padding: 24, alignItems: 'center', justifyContent: 'center' },
  hint: { color: '#666', marginTop: 6 },
  error: { color: '#c6040a', fontWeight: '600' },
  card: { 
    flexDirection: 'row', 
    backgroundColor: '#fff', 
    padding: 16, 
    borderRadius: 12, 
    marginBottom: 10,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  invNo: { fontWeight: '600', color: '#000', fontSize: 16 },
  meta: { color: '#666', marginTop: 4, fontSize: 13 },
  amount: { fontWeight: '700', color: '#000', fontSize: 16 },
});
