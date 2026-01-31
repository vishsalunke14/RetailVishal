import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { inventoryService } from '../../../services/inventoryService';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

const AddCategory: React.FC = () => {
  const { showAlert } = useAppAlert();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();

    if (!trimmedName) {
      showAlert({
        type: 'error',
        title: 'Validation',
        message: 'Please enter category name',
      });
      return;
    }

    try {
      setSaving(true);

      // Test authentication first
      const authTest = await inventoryService.testAuth();
      if (!authTest) {
        showAlert({
          type: 'error',
          title: 'Authentication Error',
          message: 'Please log in again. Your session may have expired.',
          primaryLabel: 'OK',
          onPrimaryPress: () => router.replace('/Authentication/LogIn'),
        });
        return;
      }

      await inventoryService.createCategory(trimmedName, trimmedDesc || undefined);

      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Category saved successfully',
        primaryLabel: 'OK',
        onPrimaryPress: () => router.back(),
      });
    } catch (error: any) {
      console.error('❌ Error saving category:', error);
      
      // Handle specific error cases
      if (error?.response?.status === 403) {
        showAlert({
          type: 'error',
          title: 'Session Expired',
          message: 'Your session has expired. Please log in again to continue.',
          primaryLabel: 'OK',
          onPrimaryPress: () => router.replace('/Authentication/LogIn'),
        });
      } else if (error?.response?.status === 401) {
        showAlert({
          type: 'error',
          title: 'Authentication Required',
          message: 'Please log in again to continue.',
          primaryLabel: 'OK',
          onPrimaryPress: () => router.replace('/Authentication/LogIn'),
        });
      } else {
        const msg = error?.response?.data?.message || 'Failed to save category';
        showAlert({
          type: 'error',
          title: 'Error',
          message: String(msg),
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.label}>Category Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter category name"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Description (optional)</Text>
        <TextInput
          style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
          placeholder="Enter description"
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <TouchableOpacity
          style={[styles.saveButton, (!name.trim() || saving) && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={!name.trim() || saving}
        >
          <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa', padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16 },
  label: { fontSize: 14, fontWeight: '500', color: '#333', marginBottom: 8 },
  input: {
    backgroundColor: '#f8f9fa',
    borderColor: '#4a90a4',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 48,
    fontSize: 15,
    marginBottom: 16,
  },
  saveButton: {
    backgroundColor: '#2576E0',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#a7c3ef',
  },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

export default AddCategory;
