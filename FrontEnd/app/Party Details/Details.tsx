import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Constants from 'expo-constants';
import { useLocalSearchParams } from 'expo-router';
import type { RootStackParamList } from '../(tabs)/index';
import { getSupplierById, updateSupplier } from '@/services/customerSupplierService';
import { Header } from './components/Header';
import { useLoading } from './hooks/useLoading';
import { LoadingState } from './components/LoadingState';

 type DetailsNav = NativeStackNavigationProp<RootStackParamList, 'PartyDetails'>;

export default function PartyDetails() {
  const navigation = useNavigation<DetailsNav>();
  const route = useRoute();
  const search = useLocalSearchParams<{ supplierId?: string; supplierName?: string }>();
  const [supplier, setSupplier] = useState<any | null>(null);
  const [editing, setEditing] = useState(false);
  const { loading: saving, withLoading } = useLoading();
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    const load = async () => {
      try {
        // Prefer native param, fallback to web query
        // @ts-ignore
        const params = (route as any)?.params as { supplierId?: number; supplierName?: string } | undefined;
        const idFromRoute = params?.supplierId;
        const idFromQuery = search?.supplierId ? Number(search.supplierId) : undefined;
        const supplierId = idFromRoute ?? idFromQuery;
        if (!supplierId) return;
        const userId = (Constants.expoConfig?.extra as any)?.userId ?? 1;
        const data = await getSupplierById(supplierId);
        setSupplier(data);
      } catch (e) {
        // Failed to load supplier details
      }
    };
    load();
    // no cleanup needed
  }, [(route as any)?.params, search?.supplierId]);

  useEffect(() => {
    if (supplier) {
      setForm({
        name: supplier.name ?? '',
        phone: supplier.phone ?? '',
        email: supplier.email ?? '',
        address: supplier.address ?? '',
        gstin: supplier.gstin ?? '',
        state: supplier.state ?? '',
        paymentStatus: supplier.paymentStatus ?? '',
        openingBalance: supplier.openingBalance != null ? String(supplier.openingBalance) : '',
        gstType: supplier.gstType ?? '',
      });
    }
  }, [supplier]);

  const handleSave = async () => {
    await withLoading(async () => {
      // @ts-ignore
      const params = (route as any)?.params as { supplierId?: number } | undefined;
      const idFromRoute = params?.supplierId;
      const idFromQuery = search?.supplierId ? Number(search.supplierId) : undefined;
      const supplierId = idFromRoute ?? idFromQuery;
      if (!supplierId) return;
      const payload: any = {
        name: form.name,
        phone: form.phone,
        email: form.email || undefined,
        address: form.address || undefined,
        gstin: form.gstin || undefined,
        state: form.state || undefined,
        paymentStatus: form.paymentStatus || undefined,
        openingBalance: form.openingBalance !== '' ? Number(form.openingBalance) : undefined,
        gstType: form.gstType || undefined,
      };
      const updated = await updateSupplier(supplierId, payload);
      setSupplier(updated);
      setEditing(false);
    });
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <Header
        title="Party Details"
        rightComponent={
          supplier ? (
            <TouchableOpacity onPress={() => setEditing((v) => !v)} disabled={saving}>
              <Text style={[styles.editBtnText, saving && { opacity: 0.5 }]}>
                {editing ? 'Cancel' : 'Edit'}
              </Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      {!supplier ? (
        <LoadingState message="Loading party details..." />
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }}>
          <View style={styles.card}>
            {editing ? (
              <>
                <Text style={styles.label}>Name</Text>
                <TextInput style={styles.input} value={form.name} onChangeText={(t) => setForm({ ...form, name: t })} />

                <Text style={styles.label}>Phone</Text>
                <TextInput style={styles.input} value={form.phone} onChangeText={(t) => setForm({ ...form, phone: t })} keyboardType="phone-pad" />

                <Text style={styles.label}>Email</Text>
                <TextInput style={styles.input} value={form.email} onChangeText={(t) => setForm({ ...form, email: t })} keyboardType="email-address" />

                <Text style={styles.label}>Address</Text>
                <TextInput style={styles.input} value={form.address} onChangeText={(t) => setForm({ ...form, address: t })} />

                <Text style={styles.label}>GSTIN</Text>
                <TextInput style={styles.input} value={form.gstin} onChangeText={(t) => setForm({ ...form, gstin: t })} />

                <Text style={styles.label}>State</Text>
                <TextInput style={styles.input} value={form.state} onChangeText={(t) => setForm({ ...form, state: t })} />

                <Text style={styles.label}>Payment Status</Text>
                <TextInput style={styles.input} value={form.paymentStatus} onChangeText={(t) => setForm({ ...form, paymentStatus: t })} placeholder="pay | receive" />

                <Text style={styles.label}>Opening Balance</Text>
                <TextInput style={styles.input} value={form.openingBalance} onChangeText={(t) => setForm({ ...form, openingBalance: t })} keyboardType="numeric" />

                <Text style={styles.label}>GST Type</Text>
                <TextInput style={styles.input} value={form.gstType} onChangeText={(t) => setForm({ ...form, gstType: t })} />

                <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save</Text>}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.name}>{supplier.name}</Text>
                {!!supplier.phone && <Text style={styles.row}>Phone: {supplier.phone}</Text>}
                {!!supplier.email && <Text style={styles.row}>Email: {supplier.email}</Text>}
                {!!supplier.address && <Text style={styles.row}>Address: {supplier.address}</Text>}
                {!!supplier.gstin && <Text style={styles.row}>GSTIN: {supplier.gstin}</Text>}
                {!!supplier.state && <Text style={styles.row}>State: {supplier.state}</Text>}
                <Text style={styles.row}>Payment Status: {supplier.paymentStatus ?? '-'}</Text>
                <Text style={styles.row}>Opening Balance: ₹ {Number(supplier.openingBalance ?? 0).toFixed(2)}</Text>
                {!!supplier.gstType && <Text style={styles.row}>GST Type: {supplier.gstType}</Text>}
              </>
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F5F5' },
  editBtnText: { color: '#c6040a', fontWeight: '600', fontSize: 14 },
  card: { backgroundColor: '#fff', borderRadius: 8, padding: 16, marginHorizontal: 16, marginTop: 12, borderWidth: 1, borderColor: '#e0e0e0' },
  name: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 8 },
  row: { fontSize: 14, color: '#333', marginTop: 6 },
  label: { marginTop: 10, marginBottom: 6, color: '#9aa0a6', fontSize: 12 },
  input: { backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: '#333', borderWidth: 1, borderColor: '#e0e0e0' },
  saveBtn: { marginTop: 14, backgroundColor: '#c6040a', borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
