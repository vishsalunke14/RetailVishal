import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TouchableWithoutFeedback, TextInput, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import inventoryService, { Unit } from '../../../services/inventoryService';
import { Icon } from 'react-native-elements';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

export default function UnitsSetConversion() {
  const { showAlert } = useAppAlert();
  const [units, setUnits] = useState<Unit[]>([]);
  const [baseUnit, setBaseUnit] = useState<Unit | null>(null);
  const [secondaryUnit, setSecondaryUnit] = useState<Unit | null>(null);
  const [rate, setRate] = useState<string>('');
  const [pickerFor, setPickerFor] = useState<'base' | 'secondary' | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await inventoryService.getUnits();
        // Normalized list already handled in Units page; here just trust service shape
        setUnits(res || []);
      } catch (e) {
        console.error('Failed to load units', e);
      }
    })();
  }, []);

  const filteredUnits = useMemo(() => {
    if (!search.trim()) return units;
    const q = search.toLowerCase();
    return units.filter(u => (u.name || '').toLowerCase().includes(q) || (u.short_name || '').toLowerCase().includes(q));
  }, [units, search]);

  const openPicker = (which: 'base' | 'secondary') => {
    setPickerFor(which);
    setSearch('');
  };

  const closePicker = () => setPickerFor(null);

  const onSelectUnit = (u: Unit) => {
    if (pickerFor === 'base') setBaseUnit(u);
    if (pickerFor === 'secondary') setSecondaryUnit(u);
    closePicker();
  };

  const parsedRate = Number(rate) || 0;

  const onSave = async () => {
    try {
      if (!baseUnit?.id) {
        showAlert({
          type: 'error',
          title: 'Validation',
          message: 'Please select a base unit',
        });
        return;
      }
      if (!secondaryUnit?.id) {
        showAlert({
          type: 'error',
          title: 'Validation',
          message: 'Please select a secondary unit',
        });
        return;
      }
      if (!parsedRate || parsedRate <= 0) {
        showAlert({
          type: 'error',
          title: 'Validation',
          message: 'Please enter a valid conversion rate',
        });
        return;
      }

      // Persist conversion on the base unit for now (backend has only conversionRatio on Unit)
      await inventoryService.updateUnitRecord(Number(baseUnit.id), {
        unitName: (baseUnit as any).name || (baseUnit as any).unitName,
        shortName: (baseUnit as any).short_name || (baseUnit as any).shortName,
        conversionRatio: parsedRate,
      });

      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Conversion saved',
        primaryLabel: 'OK',
        onPrimaryPress: () => router.back(),
      });
    } catch (e: any) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: String(e?.response?.data || e?.message || 'Failed to save conversion'),
      });
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#1a1a1a" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Set Conversion</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
          {/* Base unit */}
          <Text style={styles.label}>Base unit</Text>
          <TouchableOpacity style={styles.dropdown} onPress={() => openPicker('base')}>
            <Text style={styles.dropdownText}>{baseUnit?.name?.toUpperCase() || 'Select base unit'}</Text>
            <MaterialIcons name="keyboard-arrow-down" size={22} color="#777" />
          </TouchableOpacity>

          {/* Secondary unit */}
          <Text style={styles.label}>Secondary unit</Text>
          <TouchableOpacity style={styles.dropdown} onPress={() => openPicker('secondary')}>
            <Text style={styles.dropdownText}>{secondaryUnit?.name?.toUpperCase() || 'Select secondary unit'}</Text>
            <MaterialIcons name="keyboard-arrow-down" size={22} color="#777" />
          </TouchableOpacity>

          {/* Conversion rate */}
          <Text style={styles.label}>Conversion Rate</Text>
          <TextInput
            keyboardType="numeric"
            value={rate}
            onChangeText={setRate}
            placeholder="e.g., 36"
            placeholderTextColor="#999"
            style={styles.input}
          />

          {/* Preview */}
          <View style={styles.infoRow}>
            <MaterialIcons name="info" size={18} color="#4a90e2" />
            <Text style={styles.infoText}>
              1 {baseUnit?.name?.toUpperCase() || '—'} = {parsedRate} {secondaryUnit?.name?.toUpperCase() || '—'}
            </Text>
          </View>
        </ScrollView>

        {/* Bottom buttons */}
        <SafeAreaView style={styles.footerSafeArea} edges={["bottom"]}>
          <View style={styles.bottomButtons}>
            <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={() => router.back()}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.saveButton]} onPress={onSave}>
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>

        {/* Picker modal */}
        <Modal visible={pickerFor !== null} transparent animationType="fade" onRequestClose={closePicker}>
          <TouchableWithoutFeedback onPress={closePicker}>
            <View style={styles.backdrop} />
          </TouchableWithoutFeedback>
          <View style={styles.pickerSheet}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Select {pickerFor === 'base' ? 'Base' : 'Secondary'} Unit</Text>
              <TouchableOpacity onPress={closePicker}>
                <MaterialIcons name="close" size={22} color="#666" />
              </TouchableOpacity>
            </View>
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
            <ScrollView style={{ maxHeight: 300 }}>
              {filteredUnits.map(u => (
                <TouchableOpacity key={u.id} style={styles.optionRow} onPress={() => onSelectUnit(u)}>
                  <Text style={styles.optionText}>{u.name?.toUpperCase()}</Text>
                  <Text style={styles.optionSub}>{u.short_name}</Text>
                </TouchableOpacity>
              ))}
              {filteredUnits.length === 0 && (
                <Text style={styles.empty}>No units</Text>
              )}
            </ScrollView>
          </View>
        </Modal>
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

  label: { fontSize: 14, color: '#666', marginTop: 14, marginBottom: 6 },
  dropdown: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 8, paddingHorizontal: 12, height: 48 },
  dropdownText: { color: '#333', fontSize: 15 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#c6040a', borderRadius: 8, paddingHorizontal: 12, height: 48, color: '#333' },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  infoText: { marginLeft: 8, color: '#4a4a4a', fontSize: 15 },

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

  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  pickerSheet: { backgroundColor: '#fff', padding: 16, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  pickerTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f5f5', borderRadius: 8, paddingHorizontal: 12, height: 40, marginBottom: 10 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, height: '100%', color: '#333', fontSize: 14 },
  optionRow: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  optionText: { fontSize: 15, color: '#222', fontWeight: '500' },
  optionSub: { fontSize: 12, color: '#999', marginTop: 2 },
  empty: { textAlign: 'center', color: '#666', paddingVertical: 16 },
});
