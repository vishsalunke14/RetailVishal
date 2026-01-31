import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { Unit, inventoryService } from '../../../services/inventoryService';
import { Icon } from 'react-native-elements';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

type Mode = 'add' | 'edit';

export default function UnitForm() {
  const { showAlert } = useAppAlert();
  const params = useLocalSearchParams<{ mode?: string; unit?: string }>();
  const mode: Mode = (params.mode as Mode) || 'add';
  const editable: Unit | undefined = params.unit ? JSON.parse(params.unit) : undefined;

  const [name, setName] = useState<string>(editable?.name || '');
  const [shortName, setShortName] = useState<string>(editable?.short_name || '');
  const [allowDecimal, setAllowDecimal] = useState<boolean>(Boolean(editable?.allow_decimal));

  const title = useMemo(() => (mode === 'edit' ? 'Edit Unit' : 'Add Unit'), [mode]);

  const onSave = async () => {
    try {
      if (!name?.trim() || !shortName?.trim()) {
        showAlert({
          type: 'error',
          title: 'Validation',
          message: 'Please enter both Unit Name and Short Name',
        });
        return;
      }

      // Map form -> backend Unit.java fields
      const payload = {
        unitName: name.trim(),
        shortName: shortName.trim(),
        conversionRatio: null as number | null, // optional, not in form yet
      };

      if (mode === 'edit' && editable?.id) {
        await inventoryService.updateUnitRecord(Number(editable.id), payload);
      } else {
        await inventoryService.createUnit(payload);
      }

      router.back();
    } catch (err: any) {
      const message = err?.response?.data || err?.message || 'Failed to save unit';
      showAlert({
        type: 'error',
        title: 'Error',
        message: String(message),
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
          <Text style={styles.headerTitle}>{title}</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      <View style={styles.form}>
        <Text style={styles.label}>Unit Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g., BAGS"
          placeholderTextColor="#999"
          style={styles.input}
        />

        <Text style={styles.label}>Short Name</Text>
        <TextInput
          value={shortName}
          onChangeText={setShortName}
          placeholder="e.g., Bag"
          placeholderTextColor="#999"
          style={styles.input}
        />

        <TouchableOpacity style={styles.checkboxRow} onPress={() => setAllowDecimal(!allowDecimal)}>
          <View style={[styles.checkbox, allowDecimal && styles.checkboxChecked]}>
            {allowDecimal && <MaterialIcons name="check" size={16} color="#fff" />}
          </View>
          <Text style={styles.checkboxLabel}>Allow Decimal</Text>
        </TouchableOpacity>
      </View>

      {/* Footer */}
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
  form: { padding: 16 },
  label: { fontSize: 14, color: '#333', marginTop: 10, marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  checkboxChecked: { backgroundColor: '#c6040a', borderColor: '#c6040a' },
  checkboxLabel: { color: '#333', fontSize: 14 },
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


