import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useModal } from '../hooks/useModal';
import { DropdownModal } from '../components/DropdownModal';

interface GSTDetailsSectionProps {
  stateName: string;
  setStateName: (value: string) => void;
  gstType: string;
  setGstType: (value: string) => void;
  gstin: string;
  setGstin: (value: string) => void;
}

export default function GSTDetailsSection({ stateName, setStateName, gstType, setGstType, gstin, setGstin }: GSTDetailsSectionProps) {
  const gstOptions = useMemo(
    () => ['Unregistered/Consumer', 'Registered-Regular', 'Registered-Composite'],
    []
  );
  const stateOptions = useMemo(
    () => [
      'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
      'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
      'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
      'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
      'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
      'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
    ],
    []
  );

  const { visible: openGST, open: openGSTModal, close: closeGSTModal } = useModal();
  const { visible: openState, open: openStateModal, close: closeStateModal } = useModal();

  return (
    <View style={styles.card}>
      {/* GST Type */}
      <Text style={styles.label}>GST Type</Text>
      <TouchableOpacity
        activeOpacity={0.7}
        style={styles.selectRow}
        onPress={() => {
          openGSTModal();
          closeStateModal();
        }}
      >
        <Text style={styles.selectText}>{gstType}</Text>
        <Ionicons name={openGST ? 'chevron-up' : 'chevron-down'} size={18} color="#000" />
      </TouchableOpacity>
      <DropdownModal
        visible={openGST}
        onClose={closeGSTModal}
        options={gstOptions.map(opt => ({ label: opt, value: opt }))}
        selected={gstType}
        onSelect={(value) => {
          setGstType(value);
          closeGSTModal();
        }}
        title="Select GST Type"
      />

      {/* Conditional GSTIN field for Registered types */}
      {(gstType === 'Registered-Regular' || gstType === 'Registered-Composite') && (
        <View style={{ marginTop: 12 }}>
          <Text style={styles.label}>GSTIN</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter GSTIN"
            value={gstin}
            autoCapitalize="characters"
            maxLength={15}
            onChangeText={setGstin}
          />
        </View>
      )}

      {/* Spacer */}
      <View style={{ height: 12 }} />

      {/* State */}
      <Text style={styles.label}>State</Text>
      <TouchableOpacity
        activeOpacity={0.7}
        style={styles.selectRow}
        onPress={() => {
          openStateModal();
          closeGSTModal();
        }}
      >
        <Text style={styles.selectText}>{stateName}</Text>
        <Ionicons name={openState ? 'chevron-up' : 'chevron-down'} size={18} color="#000" />
      </TouchableOpacity>
      <DropdownModal
        visible={openState}
        onClose={closeStateModal}
        options={stateOptions.map(opt => ({ label: opt, value: opt }))}
        selected={stateName}
        onSelect={(value) => {
          setStateName(value);
          closeStateModal();
        }}
        title="Select State"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  label: {
    fontSize: 12,
    color: '#9aa0a6',
    marginBottom: 6,
  },
  selectRow: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    color: '#333',
    fontSize: 14,
  },
  selectText: {
    color: '#333',
    fontSize: 14,
  },
});
