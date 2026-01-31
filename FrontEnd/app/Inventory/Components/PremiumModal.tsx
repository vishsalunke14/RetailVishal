import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import MaterialIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

interface PremiumModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({ 
  visible, 
  onClose, 
  title = 'Upgrade to Premium',
  message = 'This feature is a premium feature. Upgrade to access this functionality and unlock more advanced features.'
}) => {
  const { showAlert } = useAppAlert();
  const handleUpgrade = () => {
    onClose();
    if (Platform.OS === 'web') {
      alert('Upgrade functionality coming soon!');
    } else {
      showAlert({
        type: 'info',
        title: 'Upgrade',
        message: 'Upgrade functionality coming soon!',
      });
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.header}>
            <MaterialIcon name="diamond" size={32} color="#FFD700" />
            <Text style={styles.title}>{title}</Text>
          </View>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.buttons}>
            <TouchableOpacity
              style={[styles.button, styles.buttonCancel]}
              onPress={onClose}
            >
              <Text style={styles.buttonTextCancel}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.buttonUpgrade]}
              onPress={handleUpgrade}
            >
              <Text style={styles.buttonTextUpgrade}>Upgrade</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '85%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1c3e66',
    marginLeft: 12,
  },
  message: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonCancel: {
    backgroundColor: '#f0f0f0',
  },
  buttonUpgrade: {
    backgroundColor: '#FFD700',
  },
  buttonTextCancel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  buttonTextUpgrade: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1c3e66',
  },
});

