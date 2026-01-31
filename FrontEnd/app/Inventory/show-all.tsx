import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { router } from 'expo-router';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { PremiumModal } from './Components/PremiumModal';
// Define the type for our list items
interface GridItem {
  name: string;
  icon: string;
  route: string;
}

// Define the data for the grid items
const List: GridItem[] = [
  { name: 'Import Items', icon: 'file-import-outline', route: 'Inventory/show-all/import-items' },
  { name: 'Export Items', icon: 'file-export-outline', route: 'Inventory/show-all/export-items' },
  { name: 'Item wise PnL', icon: 'finance', route: 'Inventory/show-all/item-wise-pnl' },
  { name: 'Additional Fields', icon: 'layers-plus', route: 'Inventory/show-all/additional-fields' },
  { name: 'Low Stock Summary', icon: 'clipboard-alert-outline', route: 'Inventory/show-all/low-stock-summary' },
  { name: 'Item Details', icon: 'clipboard-text-outline', route: 'Inventory/show-all/item-details' },
];

interface ShowAllModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ShowAllModal: React.FC<ShowAllModalProps> = ({ visible, onClose }) => {
  const [showPremiumModal, setShowPremiumModal] = React.useState(false);

  const handleNavigation = (route: string, itemName: string) => {
    if (itemName === 'Additional Fields') {
      setShowPremiumModal(true);
      return;
    }
    
    onClose();
    router.push(`/${route}` as any);
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}>
      <View style={styles.centeredView}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.modalView}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>More Options</Text>
            <Pressable onPress={onClose}>
              <Icon name="close" size={24} color="#000" />
            </Pressable>
          </View>

          {/* Grid of Options */}
          <View style={styles.optionsGrid}>
            {List.map((item, index) => (
              <TouchableOpacity 
                key={index} 
                style={styles.optionItem} 
                onPress={() => handleNavigation(item.route, item.name)}
                activeOpacity={0.7}
              >
                <View style={styles.iconBackground}>
                  <Icon name={item.icon} size={24} color="#1c3e66" />
                </View>
                <Text style={styles.optionText}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      <PremiumModal
        visible={showPremiumModal}
        onClose={() => setShowPremiumModal(false)}
        message="Additional Fields is a premium feature. Upgrade to access this functionality and unlock more advanced features."
      />
    </Modal>
  );
};

export default function ShowAll() {
  const [modalVisible, setModalVisible] = React.useState(true);

  const handleClose = () => {
    setModalVisible(false);
    setTimeout(() => {
      router.back();
    }, 100);
  };

  return <ShowAllModal visible={modalVisible} onClose={handleClose} />;
}

const styles = StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: 'flex-end', // Aligns modal to the bottom
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)', // Semi-transparent overlay
  },
  modalView: {
    width: '100%',
    backgroundColor: '#F5F5F5',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
  },
  optionItem: {
    alignItems: 'center',
    marginHorizontal: 15,
    marginBottom: 20,
    width: 80, // Adjust width based on your design
  },
  iconBackground: {
    backgroundColor: '#E0F3FF',
    borderRadius: 15,
    padding: 10,
    marginBottom: 8,
  },
  optionText: {
    textAlign: 'center',
    fontSize: 12,
  },
  openButton: {
    backgroundColor: '#F194FF',
    padding: 10,
    borderRadius: 20,
  },
  textStyle: {
    color: 'white',
    fontWeight: 'bold',
    textAlign: 'center',
  },
});