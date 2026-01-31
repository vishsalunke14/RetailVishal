import * as React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { useModal } from '../hooks/useModal';

// PDF Options Modal Component
interface PdfOptionsModalProps {
  visible: boolean;
  onClose: () => void;
  onOptionPress: (option: string) => void;
}

const PdfOptionsModal: React.FC<PdfOptionsModalProps> = ({
  visible,
  onClose,
  onOptionPress,
}) => {
  const options = [
    { id: "open", icon: "file-open", label: "Open PDF" },
    { id: "print", icon: "print", label: "Print PDF" },
    { id: "share", icon: "share", label: "Share PDF" },
    { id: "save", icon: "save", label: "Save PDF to Phone" },
  ];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={modalStyles.modalOverlay}>
        <SafeAreaView style={modalStyles.modalContainer}>
          <View style={modalStyles.modalContent}>
            <View style={modalStyles.header}>
              <Text style={modalStyles.headerText}>PDF Options</Text>
              <TouchableOpacity onPress={onClose} style={modalStyles.closeButton}>
                <MaterialIcons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            
            <View style={modalStyles.divider} />
            
            <View style={modalStyles.optionsContainer}>
              {options.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={modalStyles.optionItem}
                  onPress={() => onOptionPress(option.id)}
                >
                  <MaterialIcons 
                    name={option.icon as any} 
                    size={24} 
                    color="rgba(0, 0, 0, 0.5)" 
                    style={modalStyles.optionIcon}
                  />
                  <Text style={modalStyles.optionText}>{option.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

// Main PDF Component
const Pdf: React.FC = () => {
  const { visible: isModalVisible, open: openModal, close: closeModal } = useModal();

  const handleOptionPress = (option: string) => {
    // Handle each option's functionality here
    switch (option) {
      case 'open':
        // Handle open PDF
        break;
      case 'print':
        // Handle print PDF
        break;
      case 'share':
        // Handle share PDF
        break;
      case 'save':
        // Handle save PDF
        break;
    }
    closeModal();
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.pdfButton}
        onPress={openModal}
      >
        <Text style={styles.pdfButtonText}>PDF</Text>
      </TouchableOpacity>

      <PdfOptionsModal
        visible={isModalVisible}
        onClose={closeModal}
        onOptionPress={handleOptionPress}
      />
    </View>
  );
};

// Styles for the main component
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pdfButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  pdfButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

// Styles for the modal
const modalStyles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  modalContent: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  closeButton: {
    padding: 4,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    marginBottom: 16,
  },
  optionsContainer: {
    marginBottom: 8,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  optionIcon: {
    marginRight: 16,
    opacity: 0.5,
  },
  optionText: {
    fontSize: 16,
    color: 'rgba(0, 0, 0, 0.5)',
    fontWeight: '500',
  },
});

export default Pdf;