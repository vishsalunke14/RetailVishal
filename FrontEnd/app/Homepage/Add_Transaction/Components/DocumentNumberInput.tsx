import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDocumentNumber } from '../Hooks/useDocumentNumber';

interface DocumentNumberInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  documentType?: 'bill' | 'receipt' | 'order' | 'invoice';
  onPrefixChange?: (prefix: string) => void;
}

export const DocumentNumberInput: React.FC<DocumentNumberInputProps> = ({
  value,
  onChange,
  label,
  documentType = 'bill',
  onPrefixChange,
}) => {
  const {
    documentNo,
    setDocumentNo,
    tempDocumentNo,
    setTempDocumentNo,
    showModal,
    setShowModal,
    usePrefix,
    setUsePrefix,
    showAddPrefixModal,
    setShowAddPrefixModal,
    prefixName,
    setPrefixName,
    openModal,
    saveDocumentNo,
    cancelModal,
    addPrefix,
    getDisplayNumber,
  } = useDocumentNumber({ initialNumber: value });

  React.useEffect(() => {
    if (value !== documentNo) {
      setDocumentNo(value);
    }
  }, [value]);

  React.useEffect(() => {
    if (value !== documentNo) {
      setDocumentNo(value);
    }
  }, [value]);


  const documentLabels = {
    bill: 'Bill No.',
    receipt: 'Receipt No.',
    order: 'Order No.',
    invoice: 'Invoice No.',
  };

  const saveAndPropagate = () => {
    setDocumentNo(tempDocumentNo);
    onChange(tempDocumentNo);   // ✅ user-triggered
    setShowModal(false);
  };

  return (
    <>
      <View style={styles.container}>
        {label && <Text style={styles.label}>{label || documentLabels[documentType]}</Text>}
        <TouchableOpacity style={styles.inputRow} onPress={openModal}>
          <Text style={styles.valueText}>{getDisplayNumber()}</Text>
          <Ionicons name="chevron-down" size={16} color="#4a90a4" />
        </TouchableOpacity>
      </View>

      <Modal visible={showModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{documentLabels[documentType]}</Text>
              <TouchableOpacity onPress={cancelModal}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.modalInput}
              value={tempDocumentNo}
              onChangeText={setTempDocumentNo}
              keyboardType="numeric"
              placeholder="Enter number"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.prefixButton}
                onPress={() => {
                  setShowModal(false);
                  setShowAddPrefixModal(true);
                }}
              >
                <Ionicons name="add" size={18} color="#c6040a" />
                <Text style={styles.prefixButtonText}>Add Prefix</Text>
              </TouchableOpacity>
              <View style={styles.actionButtons}>
                <TouchableOpacity style={styles.cancelButton} onPress={cancelModal}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={saveAndPropagate}>
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showAddPrefixModal} transparent animationType="fade">
        <View style={styles.centerModalOverlay}>
          <View style={styles.centerCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.centerTitle}>Add Prefix</Text>
              <TouchableOpacity onPress={() => setShowAddPrefixModal(false)}>
                <Ionicons name="close" size={22} color="#333" />
              </TouchableOpacity>
            </View>
            <Text style={styles.centerLabel}>Prefix Name</Text>
            <View style={styles.centerInputWrapper}>
              <TextInput
                style={styles.centerInput}
                value={prefixName}
                onChangeText={setPrefixName}
                placeholder="e.g., INV"
                placeholderTextColor="#9aa7b2"
                autoCapitalize="characters"
              />
            </View>
            <View style={styles.centerActions}>
              <TouchableOpacity
                style={styles.centerActionButton}
                onPress={() => setShowAddPrefixModal(false)}
              >
                <Text style={[styles.centerActionText, { color: '#666' }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.centerActionButton, { backgroundColor: '#c6040a' }]}
                onPress={() => {
                  addPrefix();
                  onPrefixChange?.(prefixName);
                }}
              >
                <Text style={[styles.centerActionText, { color: '#fff' }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
  },
  valueText: {
    fontSize: 14,
    color: '#333',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  modalActions: {
    gap: 12,
  },
  prefixButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  prefixButtonText: {
    color: '#c6040a',
    marginLeft: 6,
    fontWeight: '600',
    fontSize: 14,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  saveButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#c6040a',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  centerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  centerCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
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

