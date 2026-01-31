import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import ShowAllGrid from './components/ShowAllGrid';
import PremiumUpgradeModal from './components/PremiumUpgradeModal';
import ComingSoonModal from '../../../components/App_Components/ComingSoonModal';
interface ShowAllModalProps {
  visible: boolean;
  onClose: () => void;
}

export interface ShowAllItem {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  isComingSoon?: boolean;
  isPremium?: boolean;
}

const ShowAllModal: React.FC<ShowAllModalProps> = ({
  visible,
  onClose,
}) => {
  const [showPremiumModal, setShowPremiumModal] = React.useState(false);
  const [showComingSoonModal, setShowComingSoonModal] = React.useState(false);
  const [comingSoonMessage, setComingSoonMessage] = React.useState('');

  const handleComingSoon = (featureName: string) => {
    setComingSoonMessage(`"${featureName}" is coming soon!`);
    setShowComingSoonModal(true);
  };

  const handleBalanceSheet = () => {
    // Show premium modal instead of navigating
    setShowPremiumModal(true);
  };

  // All Show All Options in a 3x3 grid
  const showAllOptions: ShowAllItem[] = [
    {
      id: 'bank-accounts',
      title: 'Bank Accounts',
      icon: 'business-outline',
      isComingSoon: true,
      onPress: () => {
        handleComingSoon('Bank Accounts');
      },
    },
    {
      id: 'day-book',
      title: 'Day Book',
      icon: 'book-outline',
      onPress: () => {
        onClose();
        router.push('/Homepage/Show_All/Show_All-Pages/Day_Book' as any);
      },
    },
    {
      id: 'all-txns-report',
      title: 'All Txns Report',
      icon: 'document-text-outline',
      onPress: () => {
        onClose();
        router.push('/Homepage/Show_All/Show_All-Pages/All_Txns_Report' as any);
      },
    },
    {
      id: 'profit-loss',
      title: 'Profit & Loss',
      icon: 'trending-up-outline',
      onPress: () => {
        onClose();
        router.push('/Homepage/Show_All/Show_All-Pages/Profit&Loss' as any);
      },
    },
    {
      id: 'balance-sheet',
      title: 'Balance Sheet',
      icon: 'document-attach-outline',
      onPress: () => {
        onClose();
        router.push('/Homepage/Show_All/Show_All-Pages/Balance_sheet' as any);
      },
    },
    {
      id: 'billwise-pnl',
      title: 'Billwise PnL',
      icon: 'receipt-outline',
      onPress: () => {
        onClose();
        router.push('/Homepage/Show_All/Show_All-Pages/Billwise_P&L' as any);
      },
    },
    {
      id: 'print-settings',
      title: 'Print Settings',
      icon: 'print-outline',
      isComingSoon: true,
      onPress: () => {
        handleComingSoon('Print Settings');
      },
    },
    {
      id: 'txn-sms-settings',
      title: 'Txn SMS Settings',
      icon: 'chatbubble-ellipses-outline',
      isComingSoon: true,
      onPress: () => {
        handleComingSoon('Txn SMS Settings');
      },
    },
    {
      id: 'txn-settings',
      title: 'Txn Settings',
      icon: 'settings-outline',
      isComingSoon: true,
      onPress: () => {
        handleComingSoon('Txn Settings');
      },
    },
  ];

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <SafeAreaView style={styles.modalContainer} edges={['bottom']}>
          <View style={styles.header}>
            <Text style={styles.modalTitle}>More Options</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollViewContent}
            showsVerticalScrollIndicator={true}
            bounces={false}
            nestedScrollEnabled={true}
            alwaysBounceVertical={false}
          >
            <View style={styles.optionsGrid}>
              <ShowAllGrid options={showAllOptions} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>

      {/* Premium Upgrade Modal */}
      <PremiumUpgradeModal
        visible={showPremiumModal}
        onClose={() => setShowPremiumModal(false)}
      />

      {/* Coming Soon Modal */}
      <ComingSoonModal
        visible={showComingSoonModal}
        onClose={() => setShowComingSoonModal(false)}
        message={comingSoonMessage}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    maxHeight: '100%',
  },
  scrollViewContent: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 30,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});

export default ShowAllModal;

