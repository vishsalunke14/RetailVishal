import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import ComingSoonModal from '../../components/App_Components/ComingSoonModal';
import { Header } from '../../app/Party Details/components/Header';
import { EmptyState } from '../../app/Party Details/components/EmptyState';
import { useModal } from '../../app/Party Details/hooks/useModal';

const TransactionSettings: React.FC = () => {
  const { visible: showComingSoon, open: openComingSoon, close: closeComingSoon } = useModal(true);

  useEffect(() => {
    openComingSoon();
  }, [openComingSoon]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <Header title="Transaction Settings" />

      {/* Transaction Settings Bar */}
      <View style={styles.settingsBar}>
        <Text style={styles.settingsBarText}>Transaction Settings</Text>
      </View>

      <EmptyState
        icon="settings-outline"
        title="Transaction Settings"
        message="This feature will be available shortly"
      />

      <ComingSoonModal
        visible={showComingSoon}
        onClose={() => {
          closeComingSoon();
          router.back();
        }}
        message="Transaction Settings feature will be available shortly."
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  settingsBar: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  settingsBarText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1976d2',
  },
});

export default TransactionSettings;
