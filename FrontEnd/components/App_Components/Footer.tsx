import React, { useRef, useState } from 'react';
import { Text, View, TouchableOpacity, StyleSheet, Modal, Animated, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, usePathname } from 'expo-router'; // <- router + current path

export default function Footer() {
  const [showComingSoon, setShowComingSoon] = useState(false);
  const scale = useRef(new Animated.Value(0.9)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const tick = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const pathname = usePathname();
  const currentPath = typeof pathname === 'string' ? pathname : '';
  const active = currentPath.includes('/Inventory/items')
    ? 'items'
    : currentPath.includes('/User-pages/Dashboard')
    ? 'dashboard'
    : currentPath.includes('/Menu-section/menu')
    ? 'menu'
    : 'home';
  const activeColor = '#c6040a';
  const inactiveColor = '#000';

  const openModal = () => {
    setShowComingSoon(true);
    scale.setValue(0.9);
    opacity.setValue(0);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
    ]).start();

    tick.setValue(0);
    pulse.setValue(0);
    Animated.loop(
      Animated.sequence([
        Animated.timing(tick, { toValue: 1, duration: 350, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(tick, { toValue: 0, duration: 350, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    ).start();
    Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1200, easing: Easing.out(Easing.quad), useNativeDriver: true })
    ).start();
  };
  return (
    <SafeAreaView edges={["bottom"]} style={styles.safeArea}> 
      <View style={styles.bottomNav}>
      <TouchableOpacity style={styles.navItem} onPress={() => router.push('/User-pages/HomePage')}>
        <Ionicons name="home" size={22} color={active === 'home' ? activeColor : inactiveColor} style={active === 'home' ? undefined : { opacity: 0.7 }} />
        <Text style={[styles.navText, active === 'home' && styles.activeNavText]}>HOME</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.navItem} onPress={() => router.push('/User-pages/Dashboard' as any)}>
        <Ionicons name="bar-chart" size={22} color={active === 'dashboard' ? activeColor : inactiveColor} style={active === 'dashboard' ? undefined : { opacity: 0.7 }} />
        <Text style={[styles.navText, active === 'dashboard' && styles.activeNavText]}>DASHBOARD</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.navItem} onPress={() => router.push('/Inventory/items')}>
        <Ionicons name="cube" size={22} color={active === 'items' ? activeColor : inactiveColor} style={active === 'items' ? undefined : { opacity: 0.7 }} />
        <Text style={[styles.navText, active === 'items' && styles.activeNavText]}>ITEMS</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.navItem} onPress={() => router.push('/Menu-section/menu')}>
        <Ionicons name="menu" size={22} color={active === 'menu' ? activeColor : inactiveColor} style={active === 'menu' ? undefined : { opacity: 0.7 }} />
        <Text style={[styles.navText, active === 'menu' && styles.activeNavText]}>MENU</Text>
      </TouchableOpacity>

      </View>

      {/* Styled Alert */}
      <Modal visible={showComingSoon} transparent animationType="fade">
        <View style={styles.overlay}>
          <Animated.View style={[styles.modalCard, { opacity, transform: [{ scale }] }]}>
            <View style={styles.badge}>
              <Animated.View
                style={[styles.pulseRing, {
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
                  transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] }) }],
                }]}
              />
              <Animated.View style={{ transform: [{ rotate: tick.interpolate({ inputRange: [0, 1], outputRange: ['-15deg', '15deg'] }) }] }}>
                <Ionicons name="time" size={22} color="#fff" />
              </Animated.View>
            </View>
            <Text style={styles.modalTitle}>Coming Soon</Text>
            <Text style={styles.modalMessage}>Menu will be available shortly.</Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setShowComingSoon(false)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    backgroundColor: '#fff',
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    borderBottomColor: '#fff',
  },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '78%', backgroundColor: '#fff', borderRadius: 14, paddingVertical: 18, paddingHorizontal: 16, alignItems: 'center' },
  badge: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#c6040a', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  pulseRing: { position: 'absolute', width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: 'rgba(255,255,255,0.8)' },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#000', marginTop: 4 },
  modalMessage: { fontSize: 13, color: '#444', textAlign: 'center', marginTop: 6 },
  primaryBtn: { marginTop: 14, backgroundColor: '#1e88e5', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 20 },
  primaryBtnText: { color: '#fff', fontWeight: '700' },
  navItem: {
    flex: 1,
    alignItems: 'center',
  },
  navText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#000',
    opacity: 0.7,
  },
  activeNavText: {
    color: '#c6040a',
    opacity: 1,
  },
});