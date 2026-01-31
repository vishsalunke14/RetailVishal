import React, { createContext, useCallback, useContext, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type AlertType = 'success' | 'error' | 'info';

type AlertOptions = {
  type?: AlertType;
  title: string;
  message: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  onPrimaryPress?: () => void;
  onSecondaryPress?: () => void;
};

type AppAlertContextValue = {
  showAlert: (options: AlertOptions) => void;
  hideAlert: () => void;
};

const AppAlertContext = createContext<AppAlertContextValue | undefined>(undefined);

export const useAppAlert = () => {
  const ctx = useContext(AppAlertContext);
  if (!ctx) {
    throw new Error('useAppAlert must be used within AppAlertProvider');
  }
  return ctx;
};

export const AppAlertProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [visible, setVisible] = useState(false);
  const [alertOptions, setAlertOptions] = useState<AlertOptions | null>(null);

  const hideAlert = useCallback(() => {
    setVisible(false);
  }, []);

  const showAlert = useCallback((options: AlertOptions) => {
    setAlertOptions(options);
    setVisible(true);
  }, []);

  const handlePrimary = () => {
    if (alertOptions?.onPrimaryPress) {
      alertOptions.onPrimaryPress();
    }
    hideAlert();
  };

  const handleSecondary = () => {
    if (alertOptions?.onSecondaryPress) {
      alertOptions.onSecondaryPress();
    }
    hideAlert();
  };

  const type: AlertType = alertOptions?.type || 'info';
  const primaryLabel = alertOptions?.primaryLabel || 'OK';
  const secondaryLabel = alertOptions?.secondaryLabel;

  const iconProps =
    type === 'success'
      ? { name: 'checkmark-circle', color: '#22c55e', bg: '#dcfce7' }
      : type === 'error'
      ? { name: 'alert-circle', color: '#ef4444', bg: '#fee2e2' }
      : { name: 'information-circle', color: '#2563eb', bg: '#dbeafe' };

  return (
    <AppAlertContext.Provider value={{ showAlert, hideAlert }}>
      {children}

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={hideAlert}
      >
        <View style={styles.alertOverlay}>
          <View style={styles.alertCard}>
            <View style={[styles.alertIconCircle, { backgroundColor: iconProps.bg }]}>
              <Ionicons name={iconProps.name as any} size={40} color={iconProps.color} />
            </View>
            {alertOptions?.title ? (
              <Text style={styles.alertTitle}>{alertOptions.title}</Text>
            ) : null}
            {alertOptions?.message ? (
              <Text style={styles.alertMessage}>{alertOptions.message}</Text>
            ) : null}

            <TouchableOpacity
              style={styles.alertPrimaryButton}
              onPress={handlePrimary}
              activeOpacity={0.85}
            >
              <Text style={styles.alertPrimaryButtonText}>{primaryLabel}</Text>
            </TouchableOpacity>

            {secondaryLabel ? (
              <TouchableOpacity
                style={styles.alertSecondaryButton}
                onPress={handleSecondary}
                activeOpacity={0.85}
              >
                <Text style={styles.alertSecondaryButtonText}>{secondaryLabel}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </Modal>
    </AppAlertContext.Provider>
  );
};

const styles = StyleSheet.create({
  alertOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  alertCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#ffffff',
    borderRadius: 18,
    paddingVertical: 20,
    paddingHorizontal: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    alignItems: 'center',
  },
  alertIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  alertMessage: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  alertPrimaryButton: {
    width: '100%',
    backgroundColor: '#c6040a',
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
    marginBottom: 10,
  },
  alertPrimaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  alertSecondaryButton: {
    paddingVertical: 8,
  },
  alertSecondaryButtonText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
});

export default AppAlertProvider;

