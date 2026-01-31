import React, { useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { Unit } from '../../../services/inventoryService';
import { Icon } from 'react-native-elements';
import { useUnits } from '../hooks/useUnits';

export default function Units() {
  const { units, loading, fetchUnits } = useUnits();
  const [search, setSearch] = useState('');

  useFocusEffect(
    useCallback(() => {
      fetchUnits();
    }, [fetchUnits])
  );

  const filteredUnits = useMemo(() => {
    if (!search.trim()) return units;
    const q = search.toLowerCase();
    return units.filter(u =>
      (u.name || '').toLowerCase().includes(q) ||
      (u.short_name || '').toLowerCase().includes(q)
    );
  }, [units, search]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.push('/Inventory/items')} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#1a1a1a" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Units</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      {/* Search */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <MaterialIcons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search Unit"
            placeholderTextColor="#999"
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      {/* Quick actions */}
      {/* <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.quickActionButton, styles.quickActionPrimary]}
            onPress={() =>
              // @ts-ignore
              navigation.navigate('Inventory/more-options/units-set-conversion')
            }
          >
            <Text style={styles.quickActionPrimaryText}>Set Conversion</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickActionButton}
            onPress={() =>
              // @ts-ignore
              navigation.navigate('Inventory/more-options/units-unit-to-items')
            }
          >
            <Text style={styles.quickActionText}>Unit to Items</Text>
          </TouchableOpacity>
        </View> */}

      {/* List */}
      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="small" color="#2576E0" />
        </View>
      ) : (
        <ScrollView style={styles.list}>
          {filteredUnits.map((u) => (
            <View key={u.id} style={styles.unitRow}>
              <View style={styles.unitInfo}>
                <Text style={styles.unitName}>{(u.name || '').toUpperCase()}</Text>
                <Text style={styles.unitShort}>{u.short_name || ''}</Text>
              </View>
              <TouchableOpacity
                style={styles.editIcon}
                onPress={() =>
                  router.push({
                    pathname: '/Inventory/more-options/unit-form',
                    params: { mode: 'edit', unit: JSON.stringify(u) },
                  })
                }
              >
                <MaterialIcons name="edit" size={20} color="#777" />
              </TouchableOpacity>
            </View>
          ))}
          {filteredUnits.length === 0 && (
            <Text style={styles.emptyText}>No units found</Text>
          )}
        </ScrollView>
      )}

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() =>
          router.push({
            pathname: '/Inventory/more-options/unit-form',
            params: { mode: 'add' },
          })
        }
      >
        <MaterialIcons name="add" size={24} color="#fff" />
        <Text style={styles.fabText}>Add Unit</Text>
      </TouchableOpacity>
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
  refreshButton: { padding: 8 },
  headerTitle: { color: '#000', fontSize: 18, fontWeight: '600', flex: 1, textAlign: 'center' },
  searchContainer: { padding: 10, backgroundColor: '#fff' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, height: '100%', color: '#333', fontSize: 14 },

  quickActions: { flexDirection: 'row', paddingHorizontal: 16, gap: 12, marginBottom: 8 },
  quickActionButton: {
    flex: 1,
    backgroundColor: '#eef3ff',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  quickActionPrimary: { backgroundColor: '#e9f0ff' },
  quickActionText: { color: '#1c3e66', fontSize: 15, fontWeight: '500' },
  quickActionPrimaryText: { color: '#1c3e66', fontSize: 15, fontWeight: '600' },

  list: { flex: 1, backgroundColor: '#f5f5f5', paddingTop: 6 },
  unitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  unitInfo: { flex: 1 },
  unitName: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 4 },
  unitShort: { fontSize: 13, color: '#666' },
  editIcon: { padding: 8 },
  loaderWrap: { paddingTop: 24 },
  emptyText: { textAlign: 'center', color: '#666', marginTop: 24 },

  fab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#c6040a",
    borderRadius: 28,
    paddingVertical: 14,
    paddingHorizontal: 22,
    position: "absolute",
    bottom: 80,
    right: 20,
    shadowColor: "#c6040a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 20,
    gap: 8,
  },
  fabText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
});


