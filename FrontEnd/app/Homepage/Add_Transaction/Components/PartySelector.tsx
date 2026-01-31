import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, FlatList, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PartySelectorProps {
  value: string;
  onChange: (party: string) => void;
  parties: string[];
  onAddParty?: (name: string) => void;
  placeholder?: string;
}

export const PartySelector: React.FC<PartySelectorProps> = ({
  value,
  onChange,
  parties,
  onAddParty,
  placeholder = 'Party *',
}) => {
  const [showModal, setShowModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPartyName, setNewPartyName] = useState('');

  const handleAddParty = () => {
    const name = newPartyName.trim();
    if (name && onAddParty) {
      onAddParty(name);
      setNewPartyName('');
      setShowAddModal(false);
    }
  };

  return (
    <>
      <TouchableOpacity style={styles.dropdown} onPress={() => setShowModal(true)}>
        <Text style={{ color: value ? '#333' : '#999' }}>{value || placeholder}</Text>
        <Ionicons name="chevron-down" size={16} color="#4a90a4" />
      </TouchableOpacity>

      <Modal visible={showModal} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPressOut={() => setShowModal(false)}
        >
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Select Party</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>
            {onAddParty && (
              <TouchableOpacity
                style={styles.addPartyButton}
                onPress={() => {
                  setShowModal(false);
                  setShowAddModal(true);
                }}
              >
                <Ionicons name="add" size={18} color="#c6040a" />
                <Text style={styles.addPartyButtonText}>Add Party</Text>
              </TouchableOpacity>
            )}
            <FlatList
              data={parties}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.partyItem}
                  onPress={() => {
                    onChange(item);
                    setShowModal(false);
                  }}
                >
                  <Text style={styles.partyItemText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {onAddParty && (
        <Modal visible={showAddModal} transparent animationType="fade">
          <View style={styles.centerModalOverlay}>
            <View style={styles.centerCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.centerTitle}>Add Party</Text>
                <TouchableOpacity onPress={() => setShowAddModal(false)}>
                  <Ionicons name="close" size={22} color="#333" />
                </TouchableOpacity>
              </View>
              <Text style={styles.centerLabel}>Party Name</Text>
              <View style={styles.centerInputWrapper}>
                <TextInput
                  style={styles.centerInput}
                  placeholder="e.g., New Party"
                  placeholderTextColor="#9aa7b2"
                  value={newPartyName}
                  onChangeText={setNewPartyName}
                />
              </View>
              <View style={styles.centerActions}>
                <TouchableOpacity
                  style={styles.centerActionButton}
                  onPress={() => setShowAddModal(false)}
                >
                  <Text style={[styles.centerActionText, { color: '#666' }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.centerActionButton, { backgroundColor: '#c6040a' }]}
                  onPress={handleAddParty}
                >
                  <Text style={[styles.centerActionText, { color: '#fff' }]}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  dropdown: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    maxHeight: '80%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  addPartyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  addPartyButtonText: {
    color: '#c6040a',
    marginLeft: 6,
    fontWeight: '600',
    fontSize: 14,
  },
  partyItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  partyItemText: {
    fontSize: 14,
    color: '#333',
  },
  centerModalOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 1100,
  },
  centerCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  centerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111',
  },
  centerLabel: {
    fontSize: 12,
    color: '#c6040a',
    marginBottom: 6,
    marginTop: 12,
  },
  centerInputWrapper: {
    borderWidth: 2,
    borderColor: '#c6040a',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 16,
  },
  centerInput: {
    fontSize: 16,
    color: '#333',
  },
  centerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 8,
  },
  centerActionButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  centerActionText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

