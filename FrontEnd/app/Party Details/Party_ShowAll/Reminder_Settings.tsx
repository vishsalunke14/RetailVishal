import React, { useState, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import ComingSoonModal from '../../../components/App_Components/ComingSoonModal';
import { Header } from '../components/Header';
import { EmptyState } from '../components/EmptyState';

export default function ReminderSettings() {
  const [showComingSoon, setShowComingSoon] = useState(true);

  useEffect(() => {
    setShowComingSoon(true);
  }, []);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <Header title="Payment Reminder Settings" />

      <EmptyState
        icon="notifications-outline"
        title="Reminder Settings"
        message="This feature will be available shortly"
      />

      <ComingSoonModal
        visible={showComingSoon}
        onClose={() => {
          setShowComingSoon(false);
          router.back();
        }}
        message="Payment Reminder Settings feature will be available shortly."
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#fff',
  },
});

