import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Dimensions, Easing, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getNotifications, markAllNotificationsAsRead, markNotificationAsRead, deleteNotification, NotificationDTO } from '../../services/notificationService';

type Notification = {
  id: number;
  title: string;
  message: string;
  time: string;
  read: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
};

type NotificationDrawerProps = {
  visible: boolean;
  onClose: () => void;
};

const NotificationDrawer: React.FC<NotificationDrawerProps> = ({ visible, onClose }) => {
  const [notifications, setNotifications] = React.useState<Notification[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [isModalVisible, setIsModalVisible] = React.useState(false);
  const slideAnim = useRef(new Animated.Value(-Dimensions.get('window').width)).current;
  const listFadeAnim = useRef(new Animated.Value(0)).current;
  const timersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  // Map backend notification to frontend format
  const mapNotification = (dto: NotificationDTO): Notification => {
    // Map icon name to Ionicons key
    const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
      'cart': 'cart',
      'cart-outline': 'cart-outline',
      'warning': 'warning',
      'warning-outline': 'warning-outline',
      'wallet': 'wallet',
      'wallet-outline': 'wallet-outline',
      'document-text': 'document-text',
      'document-text-outline': 'document-text-outline',
      'mic': 'mic',
      'mic-outline': 'mic-outline',
      'notifications': 'notifications',
      'notifications-outline': 'notifications-outline',
    };

    const iconName = dto.iconName || 'notifications-outline';
    const icon = iconMap[iconName] || 'notifications-outline';

    return {
      id: dto.id,
      title: dto.title,
      message: dto.message,
      time: dto.timeAgo || 'Just now',
      read: dto.read,
      icon: icon,
      iconColor: dto.iconColor || '#c6040a',
    };
  };

  // Fetch notifications from backend
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const data = await getNotifications();
      const mappedNotifications = data.map(mapNotification);
      setNotifications(mappedNotifications);
      listFadeAnim.setValue(0);
      Animated.timing(listFadeAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    } catch (error) {
      console.error('Error fetching notifications:', error);
      // Keep empty array on error
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible) {
      setIsModalVisible(true);
      fetchNotifications(); // Fetch notifications when drawer opens
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: -Dimensions.get('window').width,
        duration: 300,
        easing: Easing.in(Easing.ease),
        useNativeDriver: false,
      }).start(() => setIsModalVisible(false));
    }
  }, [visible, slideAnim]);

  // Clear any pending timers on unmount
  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach(clearTimeout);
      timersRef.current = {};
    };
  }, []);

  const handleNotificationPress = async (item: Notification) => {
    try {
      // Mark as read immediately if unread
      if (!item.read) {
        await markNotificationAsRead(item.id);
        setNotifications(prev =>
          prev.map(n => (n.id === item.id ? { ...n, read: true } : n)),
        );
      }

      // Clear any existing timer for this notification
      if (timersRef.current[item.id]) {
        clearTimeout(timersRef.current[item.id]);
      }

      // Schedule deletion after 5 minutes
      const timeoutId = setTimeout(async () => {
        try {
          await deleteNotification(item.id);
        } catch (error) {
          console.error('Error deleting notification:', error);
        } finally {
          setNotifications(prev => prev.filter(n => n.id !== item.id));
          delete timersRef.current[item.id];
        }
      }, 1 * 60 * 1000); // 5 minutes

      timersRef.current[item.id] = timeoutId;
    } catch (error) {
      console.error('Error handling notification press:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead();
      // Update local state
      setNotifications(notifications.map(n => ({ ...n, read: true })));
    } catch (error) {
      console.error('Error marking all as read:', error);
      // Still update UI optimistically
      setNotifications(notifications.map(n => ({ ...n, read: true })));
    }
  };

  const handleClose = () => {
    if (visible) {
      onClose(); // This will trigger the slide-out animation via the useEffect
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <Modal
      transparent
      visible={isModalVisible}
      onRequestClose={handleClose}
      animationType="none"
    >
      <View style={styles.overlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={[styles.drawerContainer, { transform: [{ translateX: slideAnim }] }]}>
          <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom', 'right']}>
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Notifications</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#c6040a" />
                <Text style={styles.loadingText}>Loading notifications...</Text>
              </View>
            ) : notifications.length > 0 ? (
              <>
                <View style={styles.actionsHeader}>
                  <TouchableOpacity onPress={markAllAsRead} disabled={unreadCount === 0}>
                    <Text style={[styles.markAllText, unreadCount === 0 && styles.disabledText]}>Mark all as read</Text>
                  </TouchableOpacity>
                </View>
                <Animated.View style={{ flex: 1, opacity: listFadeAnim }}>
                  <ScrollView contentContainerStyle={styles.scrollContent}>
                    {notifications.map((item) => (
                      <TouchableOpacity
                        key={item.id}
                        activeOpacity={0.8}
                        onPress={() => handleNotificationPress(item)}
                      >
                        <Animated.View
                          style={[
                            styles.notificationItem,
                            !item.read && styles.unreadItem,
                          ]}
                        >
                          <View style={[styles.iconContainer, { backgroundColor: `${item.iconColor}20` }]}>
                            <Ionicons name={item.icon} size={22} color={item.iconColor} />
                          </View>
                          <View style={styles.textContainer}>
                            <Text style={styles.itemTitle}>{item.title}</Text>
                            <Text style={styles.itemMessage}>{item.message}</Text>
                            <Text style={styles.itemTime}>{item.time}</Text>
                          </View>
                          {!item.read && <View style={styles.unreadDot} />}
                        </Animated.View>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </Animated.View>
              </>
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="notifications-off-outline" size={64} color="#ccc" />
                <Text style={styles.emptyText}>No notifications yet</Text>
                <Text style={styles.emptySubText}>We'll let you know when something important happens.</Text>
              </View>
            )}
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  drawerContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: Dimensions.get('window').width * 0.85,
    maxWidth: 320,
    backgroundColor: '#F5F5F5',
    shadowColor: '#000',
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    backgroundColor: '#fff',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  closeButton: {
    padding: 4,
  },
  actionsHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'flex-end',
    backgroundColor: '#F5F5F5',
  },
  markAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#c6040a',
  },
  disabledText: {
    color: '#999',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  notificationItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  unreadItem: {
    backgroundColor: '#FFF5F5',
    borderColor: '#c6040a',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  itemMessage: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    marginBottom: 6,
  },
  itemTime: {
    fontSize: 11,
    color: '#999',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#c6040a',
    marginLeft: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
});

export default NotificationDrawer;