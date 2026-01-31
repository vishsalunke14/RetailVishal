import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import { useLocalSearchParams, router } from 'expo-router';
import { Button as RNEButton, Icon } from 'react-native-elements';
import inventoryService, { Unit } from '../../../services/inventoryService';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

export default function AddItemUnitScreen() {
  const { showAlert } = useAppAlert();
  const params = useLocalSearchParams<{ selectedItemIds?: string }>();
  const selectedItemIds: string[] | undefined = params.selectedItemIds ? JSON.parse(params.selectedItemIds) : undefined;
  const [primaryUnit, setPrimaryUnit] = useState('');
  const [secondaryUnit, setSecondaryUnit] = useState('');
  const [units, setUnits] = useState<Unit[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await inventoryService.getUnits();
        setUnits(res || []);
      } catch (e) {
        console.error('Failed to load units', e);
      }
    })();
  }, []);

  const handleSave = async () => {
    try {
      if (!selectedItemIds || selectedItemIds.length === 0) {
        router.back();
        return;
      }
      if (!primaryUnit && !secondaryUnit) {
        showAlert({
          type: 'error',
          title: 'Validation',
          message: 'Please select at least one unit',
        });
        return;
      }

      // Update each item with selected units (fallback to PUT /items/{id})
      await Promise.all(
        selectedItemIds.map((id) =>
          inventoryService.updateItem(Number(id), {
            ...(primaryUnit ? { primaryUnit } : {}),
            ...(secondaryUnit ? { secondaryUnit } : {}),
          })
        )
      );
      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Units updated for selected items',
        primaryLabel: 'OK',
        onPrimaryPress: () => router.back(),
      });
    } catch (e: any) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: String(e?.response?.data || e?.message || 'Failed to update items'),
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
          <Text style={styles.headerTitle}>Select Unit</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView >

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {!!selectedItemIds?.length && (
            <Text style={styles.subtitle}>{selectedItemIds.length} item(s) selected</Text>
          )}

          <View style={styles.pickerContainer}>
            <Text style={styles.pickerLabel}>Primary Unit</Text>
            <Picker
              selectedValue={primaryUnit}
              onValueChange={(itemValue: string | number) => setPrimaryUnit(String(itemValue))}
              style={styles.picker}
            >
              <Picker.Item label="Select Primary Unit" value="" />
              {units.map(u => (
                <Picker.Item key={String(u.id)} label={(u as any).name || (u as any).unitName} value={(u as any).name || (u as any).unitName} />
              ))}
            </Picker>
          </View>

          <View style={styles.pickerContainer}>
            <Text style={styles.pickerLabel}>Secondary Unit</Text>
            <Picker
              selectedValue={secondaryUnit}
              onValueChange={(itemValue: string | number) => setSecondaryUnit(String(itemValue))}
              style={styles.picker}
            >
              <Picker.Item label="Select Secondary Unit" value="" />
              {units.map(u => (
                <Picker.Item key={String(u.id)} label={(u as any).name || (u as any).unitName} value={(u as any).name || (u as any).unitName} />
              ))}
            </Picker>
          </View>
        </View>
      </ScrollView>

      {/* Footer Buttons */}
      <SafeAreaView style={styles.footerSafeArea} edges={["bottom"]}>
        <View style={styles.footer}>
          <RNEButton
            title="Cancel"
            type="outline"
            containerStyle={styles.buttonContainer}
            buttonStyle={styles.cancelButton}
            titleStyle={styles.cancelButtonText}
            onPress={() => router.back()}
          />

          <RNEButton
            title="Save"
            containerStyle={styles.buttonContainer}
            buttonStyle={styles.saveButton}
            titleStyle={styles.saveButtonText}
            onPress={handleSave}
          />
        </View>
      </SafeAreaView>
    </View >
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  headerSafeArea: {
    backgroundColor: '#fff',
    zIndex: 10,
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
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    textAlign: 'center',
    marginHorizontal: 16,
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    flexGrow: 1,
    paddingBottom: 120,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  pickerContainer: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  pickerLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  picker: {
    paddingBottom: 20,
    height: 50,
    width: '100%',
  },
  footerSafeArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  buttonContainer: {
    flex: 1,
    marginHorizontal: 5,
  },
  cancelButton: {
    borderColor: '#E0E0E0',
    borderWidth: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 12,
  },
  cancelButtonText: {
    color: '#c6040a',
    fontWeight: '600',
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: '#c6040a',
    borderRadius: 8,
    paddingVertical: 12,
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});
