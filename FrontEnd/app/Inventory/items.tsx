import React from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Animated,
  Easing,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import Icon from "react-native-vector-icons/Feather";
import MaterialIcon from "react-native-vector-icons/MaterialCommunityIcons";
import Ionicons from '@expo/vector-icons/Ionicons';
import Footer from "../../components/App_Components/Footer";
import Header from "../../components/App_Components/header";
import LoadingSpinner from "../../components/App_Components/LoadingSpinner";
import MoreOptionsModal from "./more-options/more-options-dropdown";
import { ShowAllModal } from "./show-all";
import { getUserData, type UserData } from "../../utils/auth";
import { useInventoryData } from "./hooks/useInventoryData";
import { useVoiceRecording } from "./hooks/useVoiceRecording";
import { ItemCard } from "./Components/ItemCard";
import { PremiumModal } from "./Components/PremiumModal";
import { VoiceAssistantModal } from "./Components/VoiceAssistantModal";
import type { ItemPageProps, Item } from "./hooks/types";

const ItemPage: React.FC<ItemPageProps> = (props) => {
  const [isMoreOptionsVisible, setIsMoreOptionsVisible] = React.useState(false);
  const [showComingSoon, setShowComingSoon] = React.useState(false);
  const [showAllModalVisible, setShowAllModalVisible] = React.useState(false);
  const [showPremiumModal, setShowPremiumModal] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [userData, setUserData] = React.useState<UserData | null>(null);
  
  const scale = React.useRef(new Animated.Value(0.9)).current;
  const opacity = React.useRef(new Animated.Value(0)).current;
  const tick = React.useRef(new Animated.Value(0)).current;
  const pulse = React.useRef(new Animated.Value(0)).current;

  const { items, loading, error, fetchItems } = useInventoryData();
  
  const {
    isProcessing,
    isRecording,
    isListening,
    collectedItemData,
    currentQuestion,
    lastRecognized,
    handleMicPress,
    sendAudioToServer,
  } = useVoiceRecording(fetchItems);

  useFocusEffect(
    React.useCallback(() => {
      fetchItems();
      const loadUserData = async () => {
        const data = await getUserData();
        setUserData(data);
      };
      loadUserData();
    }, [fetchItems])
  );

  const handleFilterPress = () => {
    // Handle filter button press
  };

  const openComingSoonModal = () => {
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

  const handleAddItemPress = () => {
    router.push({
      pathname: '/Inventory/add_items',
      params: {
        isNewItem: 'true',
        item: JSON.stringify({
          id: '',
          name: '',
          salePrice: 0,
          purchasePrice: 0,
          stock: 0,
          hsnCode: '',
          unit: 'pcs',
          taxRate: 'GST 18%',
          category: ''
        })
      }
    });
  };

  const handleItemPress = (item: Item) => {
    if (props.onItemPress) {
      props.onItemPress(item);
    } else {
      router.push({
        pathname: '/Inventory/item-details/item-details-item-page',
        params: {
          id: item.id?.toString() || '',
          item: JSON.stringify({
            id: item.id,
            name: item.name,
            salePrice: item.salePrice || 0,
            purchasePrice: item.purchasePrice || 0,
            stock: item.quantity || 0,
            quantity: item.quantity || 0,
            hsnCode: item.hsnSacCode || '',
            hsnSacCode: item.hsnSacCode,
            unit: item.primaryUnit || 'pcs',
            primaryUnit: item.primaryUnit,
            taxRate: item.taxRate,
            category: typeof item.category === 'string' ? item.category : item.category?.name || '',
            code: item.code,
            itemCode: item.code,
          })
        }
      });
    }
  };

  const handleProfileNavigation = () => {
    router.push('/User-pages/Profile');
  };

  const filteredItems = React.useMemo(() => {
    if (!searchQuery.trim()) {
      return items;
    }
    const lowerQuery = searchQuery.toLowerCase();
    return items.filter(item => {
      const nameMatch = item.name.toLowerCase().includes(lowerQuery);
      const codeMatch = item.code?.toLowerCase().includes(lowerQuery);
      const categoryName = typeof item.category === 'string'
        ? item.category
        : item.category?.name;
      const categoryMatch = categoryName?.toLowerCase().includes(lowerQuery);
      return nameMatch || codeMatch || categoryMatch;
    });
  }, [items, searchQuery]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right", "bottom"]}>
      <View style={styles.container}>
        <Header username={userData?.username || "User"} onUserPress={handleProfileNavigation} />

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quick Links</Text>
            <View style={styles.quickLinksContainer}>
              <View style={styles.quickLinksRow}>
                <TouchableOpacity style={{ alignItems: "center" }} onPress={() => setShowPremiumModal(true)}>
                  <View style={styles.quickLinkIconContainer}>
                    <Icon name="shopping-bag" size={24} color="#333" style={styles.quickLinkIcon} />
                    <View style={styles.premiumBadge}>
                      <Ionicons name="diamond" size={10} color="#FFD700" />
                    </View>
                  </View>
                  <Text style={styles.quickLinkText}>Online Store</Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ alignItems: "center" }} onPress={() => router.push('/Inventory/stockSummary')}>
                  <Icon name="bar-chart-2" size={24} color="#333" style={styles.quickLinkIcon} />
                  <Text style={styles.quickLinkText}>Stock Summary</Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ alignItems: "center" }} onPress={() => router.push('/Inventory/item-settings')}>
                  <Icon name="settings" size={24} color="#333" style={styles.quickLinkIcon} />
                  <Text style={styles.quickLinkText}>Item Settings</Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ alignItems: "center" }} onPress={() => setShowAllModalVisible(true)}>
                  <Icon name="grid" size={24} color="#333" style={styles.quickLinkIcon} />
                  <Text style={styles.quickLinkText}>Show All</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.divider} />
            <View style={styles.itemsListContainer}>
              <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                  <Icon name="search" size={20} color="#666" style={styles.searchIcon} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search items..."
                    placeholderTextColor="#999"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                  <TouchableOpacity onPress={handleFilterPress} style={styles.filterButton}>
                    <MaterialIcon name="filter-variant" size={22} color="#666" />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity 
                  style={styles.showMore} 
                  onPress={() => setIsMoreOptionsVisible(true)}
                >
                  <MaterialIcon name="dots-vertical" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Items ({items?.length || 0})</Text>
                  {items && items.length > 5 && (
                    <TouchableOpacity 
                      style={styles.viewAllButton}
                      onPress={() => router.push('/Inventory/stockSummary')}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.viewAllText}>View All</Text>
                      <Ionicons name="chevron-forward" size={16} color="#c6040a" />
                    </TouchableOpacity>
                  )}
                </View>
                <View style={styles.itemsListContainer}>
                  {loading ? (
                    <View style={styles.loadingContainer}>
                      <LoadingSpinner size={100} />
                      <Text style={styles.loadingText}>Loading items...</Text>
                    </View>
                  ) : error ? (
                    <View style={styles.errorContainer}>
                      <Text style={styles.errorText}>{error}</Text>
                      <TouchableOpacity 
                        style={styles.retryButton} 
                        onPress={fetchItems}
                      >
                        <Text style={styles.retryButtonText}>Retry</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <>
                      {filteredItems?.slice(0, 5).map((item) => (
                        <ItemCard
                          key={item.id || Math.random()}
                          item={item}
                          onPress={handleItemPress}
                        />
                      )) || null}

                      {!filteredItems?.length && !loading && (
                        <Text style={styles.noItemsText}>No items found. Tap 'Add New Item' to start!</Text>
                      )}
                    </>
                  )}
                </View>
              </View>
            </View>
          </View>
        </ScrollView>

        <TouchableOpacity
          style={styles.addNewButton}
          onPress={handleAddItemPress}
        >
          <MaterialIcon name="plus" size={24} color="#fff" />
          <Text style={styles.addNewText}>Add New Item</Text>
          <TouchableOpacity
            style={[
              styles.micButton,
              isProcessing && styles.micButtonActive,
              isRecording && styles.micButtonRecording
            ]}
            onPress={handleMicPress}
            onLongPress={async () => {
              if (isListening) {
                await sendAudioToServer();
              }
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialIcon 
              name={isProcessing ? (isRecording ? "microphone" : "stop-circle") : "microphone"} 
              size={20} 
              color={isProcessing ? "#c6040a" : "#0079C0"} 
            />
          </TouchableOpacity>
        </TouchableOpacity>

      </View>
      <Footer />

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
            <Text style={styles.modalMessage}>This feature will be available shortly.</Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setShowComingSoon(false)}>
              <Text style={styles.primaryBtnText}>OK</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      <MoreOptionsModal
        isVisible={isMoreOptionsVisible}
        onClose={() => setIsMoreOptionsVisible(false)}
        onMarkActivePress={() => {}}
        onMarkInactivePress={() => {}}
        onUnitsPress={() => {
          router.push('/Inventory/layout/select-unit');
        }}
      />

      <ShowAllModal 
        visible={showAllModalVisible} 
        onClose={() => setShowAllModalVisible(false)} 
      />

      <PremiumModal
        visible={showPremiumModal}
        onClose={() => setShowPremiumModal(false)}
        message="My Online Store is a premium feature. Upgrade to access this functionality and unlock more advanced features."
      />

      <VoiceAssistantModal
        visible={isProcessing}
        isRecording={isRecording}
        isListening={isListening}
        currentQuestion={currentQuestion}
        lastRecognized={lastRecognized}
        collectedItemData={collectedItemData}
        onClose={handleMicPress}
      />
    </SafeAreaView>
  );
};

export default ItemPage;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '78%', backgroundColor: '#fff', borderRadius: 14, paddingVertical: 18, paddingHorizontal: 16, alignItems: 'center' },
  badge: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#c6040a', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  pulseRing: { position: 'absolute', width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: 'rgba(255,255,255,0.8)' },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#000', marginTop: 4 },
  modalMessage: { fontSize: 13, color: '#444', textAlign: 'center', marginTop: 6 },
  primaryBtn: { marginTop: 14, backgroundColor: '#1e88e5', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 20 },
  primaryBtnText: { color: '#fff', fontWeight: '700' },
  scrollContent: {
    paddingBottom: 180,
  },
  section: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  viewAllButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#FFF5F5",
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#c6040a",
    marginRight: 4,
  },
  quickLinksContainer: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    marginTop: 8,
  },
  quickLinksRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  quickLinkIconContainer: {
    position: 'relative',
    marginBottom: 4,
    marginHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLinkIcon: {
    // Icon styling handled by the Icon component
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
    zIndex: 10,
  },
  quickLinkText: {
    textAlign: "center",
    fontSize: 12,
    color: "#222",
    fontWeight: "500",
    paddingTop: 3,
    paddingEnd: 7,
    paddingStart: 7,
    marginTop: 2, 
  },
  divider: {
    borderBottomColor: "#E0E0E0",
    borderBottomWidth: 1,
    marginVertical: 16,
  },
  itemsListContainer: {
    padding: -1,
  },
  noItemsText: {
    textAlign: 'center',
    padding: 20,
    color: '#999',
    fontSize: 16,
  },
  addNewButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#c6040a",
    borderRadius: 30,
    paddingVertical: 12,
    paddingHorizontal: 20,
    position: "absolute",
    bottom: 90,
    alignSelf: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
    zIndex: 10,
  },
  addNewText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
    marginLeft: 8,
    marginRight: 12,
  },
  micButton: {
    backgroundColor: '#E0F3FF',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    borderWidth: 2,
    borderColor: '#B6E0FA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 6,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    padding: 0,
    height: '100%',
  },
  showMore: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  filterButton: {
    padding: 4,
    marginLeft: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 16,
    color: '#dc3545',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#c6040a',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  micButtonActive: {
    backgroundColor: '#FFE5E5',
    borderColor: '#c6040a',
  },
  micButtonRecording: {
    backgroundColor: '#FFE5E5',
    borderColor: '#c6040a',
  },
});
