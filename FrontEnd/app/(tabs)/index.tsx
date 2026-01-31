import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { isAuthenticated } from '../../utils/auth';
import MaintenanceScreen from '../../components/Maintainance/Maintanance_screen';
import { pingServer } from '../../services/healthService';

// Type definitions for navigation (used by other files)
export type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  HomePage: undefined;
  PartyDetails: undefined;
  Items: undefined;
  Menu: undefined;
};

export default function TabIndex() {
  const router = useRouter();
  const videoRef = useRef<Video>(null);
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    checkInitialRoute();
  }, []);

  const checkInitialRoute = async () => {
    try {
      // First, check if server is reachable. If not, show maintenance screen.
      const serverUp = await pingServer();
      if (!serverUp) {
        setIsMaintenanceMode(true);
        setIsChecking(false);
        return;
      }

      // Server reachable: proceed with auth flow
      const authenticated = await isAuthenticated();
      const target = authenticated ? '/User-pages/HomePage' : '/Authentication/LogIn';
      // show splash for complete 5 second animation
      await new Promise(resolve => setTimeout(resolve, 5000));
      router.replace(target);
    } catch (error) {
      // If error checking auth, default to login
      await new Promise(resolve => setTimeout(resolve, 5000));
      router.replace('/Authentication/LogIn');
    } finally {
      setIsChecking(false);
    }
  };

  // Show maintenance screen if server is down
  if (isMaintenanceMode) {
    return <MaintenanceScreen />;
  }

  // Show video animation while checking authentication
  if (isChecking) {
    return (
      <View style={styles.container}>
        <Video
          ref={videoRef}
          source={require('../../assets/logo-animation.mp4')}
          style={styles.video}
          resizeMode={ResizeMode.CONTAIN}
          shouldPlay
          isLooping={false}
          isMuted={false}
        />
      </View>
    );
  }

  // Fallback (should not reach here)
  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  video: {
    width: '100%',
    height: '100%',
  },
});
