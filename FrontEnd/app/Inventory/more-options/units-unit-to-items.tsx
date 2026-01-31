import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import inventoryService from '../../../services/inventoryService';
import { Icon } from 'react-native-elements';

type ItemRow = { id: string; name: string; code?: string; selected: boolean };

export default function UnitsUnitToItems() {
  const params = useLocalSearchParams<{ selectedIds?: string }>();
  const preselectedIds: string[] = params.selectedIds ? JSON.parse(params.selectedIds) : [];

  const [items, setItems] = useState<ItemRow[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const data = await inventoryService.getItems();
        const mapped: ItemRow[] = (data || []).map((i: any) => ({
          id: String(i.id),
          name: i.name,
          code: i.code,
          selected: preselectedIds.includes(String(i.id)),
        }));
        setItems(mapped);
      } catch (e) {
        console.error('Failed to load items', e);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(x => x.name.toLowerCase().includes(q) || (x.code || '').toLowerCase().includes(q));
  }, [items, search]);

  const toggle = (id: string) => {
    setItems(prev => prev.map(x => (x.id === id ? { ...x, selected: !x.selected } : x)));
  };

  const selectedIds = items.filter(i => i.selected).map(i => i.id);
  const selectedCount = selectedIds.length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#1a1a1a" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Add Items to Unit</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

        {/* Search */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <MaterialIcons name="search" size={20} color="#666" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search Items by Name or Code"
              placeholderTextColor="#999"
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>

        {/* Items list */}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 4 }}>
          {filtered.map(it => (
            <View key={it.id} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{it.name}</Text>
                {!!it.code && <Text style={styles.itemSub}>({it.code})</Text>}
              </View>
              <TouchableOpacity style={styles.checkbox} onPress={() => toggle(it.id)}>
                {it.selected && <MaterialIcons name="check" size={18} color="#fff" />}
              </TouchableOpacity>
            </View>
          ))}
          {filtered.length === 0 && <Text style={styles.empty}>No items</Text>}
        </ScrollView>

        <View style={styles.bottomBar}>
          <Text style={styles.countText}>{selectedCount} selected</Text>
        </View>

        {/* Bottom buttons */}
        <SafeAreaView style={styles.footerSafeArea} edges={["bottom"]}>
          <View style={styles.bottomButtons}>
            <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={() => router.back()}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.saveButton]}
              onPress={() => {
                if (selectedIds.length === 0) {
                  router.back();
                  return;
                }
                router.push({
                  pathname: '/Inventory/layout/select-unit',
                  params: { selectedItemIds: JSON.stringify(selectedIds) },
                });
              }}
            >
              <Text style={styles.saveButtonText}>Next</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  headerSafeArea: {
    backgroundColor: '#fff',
  },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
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
  backButton: { padding: 8 },
  headerTitle: { color: '#000', fontSize: 18, fontWeight: '600', flex: 1, textAlign: 'center' },

  searchContainer: { padding: 10, backgroundColor: '#fff' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f5f5', borderRadius: 8, paddingHorizontal: 12, height: 40 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, height: '100%', color: '#333', fontSize: 14 },

  itemRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#fff', 
    borderRadius: 12,
    borderBottomWidth: 1, 
    borderBottomColor: '#F0F0F0', 
    paddingHorizontal: 16, 
    paddingVertical: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  itemName: { fontSize: 15, color: '#222', fontWeight: '500' },
  itemSub: { fontSize: 12, color: '#888', marginTop: 2 },
  checkbox: { width: 22, height: 22, borderRadius: 5, borderWidth: 1, borderColor: '#c6040a', alignItems: 'center', justifyContent: 'center', backgroundColor: '#c6040a' },
  empty: { textAlign: 'center', color: '#666', paddingVertical: 16 },

  bottomBar: { paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#eee', backgroundColor: '#fff' },
  countText: { color: '#666' },

  footerSafeArea: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  bottomButtons: { 
    flexDirection: 'row', 
    padding: 16, 
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 4,
  },
  button: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginHorizontal: 4 },
  cancelButton: { backgroundColor: '#f5f5f5', borderWidth: 1, borderColor: '#E0E0E0' },
  saveButton: { 
    backgroundColor: '#c6040a',
    shadowColor: '#c6040a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  cancelButtonText: { color: '#c6040a', fontSize: 16, fontWeight: '500' },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '500' },
});
