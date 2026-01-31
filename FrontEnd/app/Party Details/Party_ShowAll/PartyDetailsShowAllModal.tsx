import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useModal } from '../hooks/useModal';
import { PremiumModal } from '../../Inventory/Components/PremiumModal';
import ComingSoonModal from '../../../components/App_Components/ComingSoonModal';

interface PartyDetailsShowAllModalProps {
  visible: boolean;
  onClose: () => void;
}

interface PartyDetailsItem {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  isPremium?: boolean;
  isComingSoon?: boolean;
}

const PartyDetailsShowAllModal: React.FC<PartyDetailsShowAllModalProps> = ({
  visible,
  onClose,
}) => {
  const { visible: showPremiumModal, open: openPremiumModal, close: closePremiumModal } = useModal();
  const [showComingSoonModal, setShowComingSoonModal] = React.useState(false);
  const [comingSoonMessage, setComingSoonMessage] = React.useState('');

  const handleInviteParty = () => {
    onClose();
    // Navigate to add party form with invite option
    router.push('/Party Details/Parties/PartyFrom' as any);
  };

  const handleWhatsAppMarketing = () => {
    openPremiumModal();
  };

  const handleComingSoon = (featureName: string) => {
    setComingSoonMessage(`${featureName} feature will be available shortly.`);
    setShowComingSoonModal(true);
  };

  // Party Details Show All Options
  const partyDetailsOptions: PartyDetailsItem[] = [
    {
      id: 'loyalty-points',
      title: 'Loyalty Points',
      icon: 'star-outline',
      isComingSoon: true,
      onPress: () => {
        handleComingSoon('Loyalty Points');
      },
    },
    {
      id: 'invite-party',
      title: 'Invite Party',
      icon: 'person-add-outline',
      onPress: handleInviteParty,
    },
    {
      id: 'partywise-pnl',
      title: 'Partywise PnL',
      icon: 'stats-chart-outline',
        onPress: () => {
            onClose();
            router.push('/Party Details/Party_ShowAll/Partywise_PnL' as any);
        },
    },
    {
      id: 'all-parties-report',
      title: 'All Parties Report',
      icon: 'document-text-outline',
      onPress: () => {
        onClose();
        router.push('/Party Details/Party_ShowAll/All_Parties_Report' as any);
      },
    },
    {
      id: 'reminder-settings',
      title: 'Reminder Settings',
      icon: 'notifications-outline',
      isComingSoon: true,
      onPress: () => {
        handleComingSoon('Reminder Settings');
      },
    },
    {
      id: 'whatsapp-marketing',
      title: 'WhatsApp Marketing',
      icon: 'logo-whatsapp',
      onPress: handleWhatsAppMarketing,
      isPremium: true,
    },
    {
      id: 'import-party',
      title: 'Import Party',
      icon: 'download-outline',
      onPress: () => {
        onClose();
        router.push('/Party Details/Parties/Import_Party' as any);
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
              {partyDetailsOptions.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.optionItem,
                    item.isComingSoon && styles.optionItemDisabled,
                  ]}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.iconContainer,
                      item.isComingSoon && styles.iconContainerDisabled,
                    ]}
                  >
                    <Ionicons 
                      name={item.icon} 
                      size={20} 
                      color={item.isComingSoon ? "#999" : "#333"} 
                    />
                    {item.isPremium && (
                      <View style={styles.premiumBadge}>
                        <Ionicons name="diamond" size={10} color="#FFD700" />
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.itemTitle,
                      item.isComingSoon && styles.itemTitleDisabled,
                    ]}
                  >
                    {item.title}
                  </Text>
                  {item.isComingSoon && (
                    <View style={styles.comingSoonBadge}>
                      <Text style={styles.comingSoonBadgeText}>Coming Soon</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>

      <PremiumModal
        visible={showPremiumModal}
        onClose={closePremiumModal}
        title="Upgrade to Premium"
        message="WhatsApp Marketing is a premium feature. Upgrade to access this functionality and unlock more advanced features."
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
  optionItem: {
    alignItems: 'center',
    marginBottom: 25,
    paddingHorizontal: 5,
    width: '31%',
    position: 'relative',
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    alignSelf: 'center',
  },
  iconContainerDisabled: {
    backgroundColor: '#f5f5f5',
    borderColor: '#e0e0e0',
  },
  itemTitle: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 16,
    width: '100%',
  },
  itemTitleDisabled: {
    color: '#999',
  },
  optionItemDisabled: {
    opacity: 0.6,
  },
  comingSoonBadge: {
    backgroundColor: '#E8E8E8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
  },
  comingSoonBadgeText: {
    fontSize: 9,
    color: '#666',
    fontWeight: '600',
  },
  premiumBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#fff',
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFD700',
  },
});

export default PartyDetailsShowAllModal;

