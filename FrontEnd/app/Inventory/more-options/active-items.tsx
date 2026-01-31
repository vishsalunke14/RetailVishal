import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { Icon } from 'react-native-elements';
import { useInventoryStatus, InventoryItem } from '../hooks/useInventoryStatus';

interface BaseItem {
  id: string;
  name: string;
  price: string;
  selected?: boolean;
}

interface Item extends BaseItem {
  sku: string;
  image?: string;
}

interface Service extends BaseItem {
  duration: string;
  category: string;
}

type TabType = 'items' | 'services';

interface ActiveItemsProps {
  isVisible: boolean;
  onClose: () => void;
  onMarkActivePress: () => void;
  onMarkInactivePress: () => void;
  onUnitsPress: () => void;
}

export default function ActiveItems({
  isVisible,
  onClose,
  onMarkActivePress,
  onMarkInactivePress,
  onUnitsPress,
}: ActiveItemsProps) {
  const [activeTab, setActiveTab] = useState<TabType>('items');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectAll, setSelectAll] = useState(false);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const { items: inventoryItems, loading, loadActiveInventory, updateInventoryStatus } = useInventoryStatus();

  useEffect(() => {
    loadActiveInventory();
  }, [loadActiveInventory]);

  useEffect(() => {
    setItems(inventoryItems);
  }, [inventoryItems]);

  const [services, setServices] = useState<Service[]>([
    {
      id: 's1',
      name: 'Home Delivery',
      price: '₹ 50.00',
      duration: 'Same day',
      category: 'Delivery',
      selected: false,
    },
    {
      id: 's2',
      name: 'Gift Wrapping',
      price: '₹ 100.00',
      duration: '15 mins',
      category: 'Packaging',
      selected: false,
    },
    {
      id: 's3',
      name: 'Installation',
      price: '₹ 500.00',
      duration: '1 hour',
      category: 'Setup',
      selected: false,
    },
  ]);

  const getSelectedCount = () => {
    return activeTab === 'items' 
      ? items.filter(item => item.selected).length
      : services.filter(service => service.selected).length;
  };

  const toggleSelectAll = () => {
    const newSelectAll = !selectAll;
    setSelectAll(newSelectAll);
    
    if (activeTab === 'items') {
      setItems(items.map(item => ({
        ...item,
        selected: newSelectAll
      })));
    } else {
      setServices(services.map(service => ({
        ...service,
        selected: newSelectAll
      })));
    }
  };

  const markSelectedInactive = async () => {
    try {
      const selected = items.filter(i => i.selected);
      if (selected.length === 0) return;
      
      const selectedIds = selected.map(i => i.id);
      await updateInventoryStatus(selectedIds, false);
      await loadActiveInventory();
      setSelectAll(false);
    } catch (e: any) {
      alert(e.message || 'Failed to mark items inactive');
    }
  };

  const toggleItemSelection = (id: string) => {
    if (activeTab === 'items') {
      setItems(items.map(item => 
        item.id === id ? { ...item, selected: !item.selected } : item
      ));
    } else {
      setServices(services.map(service => 
        service.id === id ? { ...service, selected: !service.selected } : service
      ));
    }
  };

  // Filter items or services based on search query
  const filteredData = activeTab === 'items'
    ? items.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : services.filter(service =>
        service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        service.category.toLowerCase().includes(searchQuery.toLowerCase())
      );

  return (
    <View style={styles.container}>
      {/* Header */}
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#1a1a1a" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            Active {activeTab === 'items' ? 'Items' : 'Services'}
          </Text>
          <View style={styles.headerRight} />
        </View>
      </SafeAreaView>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'items' && styles.activeTab]}
            onPress={() => setActiveTab('items')}
          >
            <Text style={[styles.tabText, activeTab === 'items' && styles.activeTabText]}>
              Items
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, styles.lockedTab]}
            disabled={true}
          >
            <View style={styles.lockedTabContent}>
              <Text style={[styles.tabText, styles.lockedTabText]}>Services</Text>
              <Ionicons name="lock-closed" size={14} color="#999" style={styles.lockIcon} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <MaterialIcons name="search" size={20} color="#666" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder={`Search ${activeTab}...`}
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>

        {/* Select All */}
        <View style={styles.selectAllContainer}>
          <TouchableOpacity
            style={styles.selectAllButton}
            onPress={toggleSelectAll}
          >
            <View style={[styles.checkbox, selectAll && styles.checkboxSelected]}>
              {selectAll && (
                <MaterialIcons name="check" size={16} color="white" />
              )}
            </View>
            <Text style={styles.selectAllText}>Select All</Text>
          </TouchableOpacity>
          <Text style={styles.selectedCount}>
            {getSelectedCount()} Selected
          </Text>
        </View>

        {/* Item/Service List */}
        <ScrollView style={styles.itemsList}>
          {activeTab === 'items' ? (
            filteredData.map((item) => (
              <View key={item.id} style={styles.itemCard}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemSku}>SKU: {(item as Item).sku}</Text>
                </View>
                <Text style={styles.itemPrice}>{item.price}</Text>
                <TouchableOpacity
                  style={styles.checkboxContainer}
                  onPress={() => toggleItemSelection(item.id)}
                >
                  <View style={[styles.checkbox, item.selected && styles.checkboxSelected]}>
                    {item.selected && <MaterialIcons name="check" size={16} color="#fff" />}
                  </View>
                </TouchableOpacity>
              </View>
            ))
          ) : (
            filteredData.map((service) => (
              <View key={service.id} style={styles.itemCard}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{service.name}</Text>
                  <View style={styles.serviceDetails}>
                    <Text style={styles.serviceCategory}>{(service as Service).category}</Text>
                    <Text style={styles.serviceDuration}>• {(service as Service).duration}</Text>
                  </View>
                </View>
                <Text style={styles.itemPrice}>{service.price}</Text>
                <TouchableOpacity
                  style={styles.checkboxContainer}
                  onPress={() => toggleItemSelection(service.id)}
                >
                  <View style={[styles.checkbox, service.selected && styles.checkboxSelected]}>
                    {service.selected && <MaterialIcons name="check" size={16} color="#fff" />}
                  </View>
                </TouchableOpacity>
              </View>
            ))
          )}
        </ScrollView>

        {/* Bottom Buttons */}
        <SafeAreaView style={styles.footerSafeArea} edges={["bottom"]}>
          <View style={styles.bottomButtons}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={() => router.back()}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.markInactiveButton]}
              onPress={markSelectedInactive}
            >
              <Text style={styles.markInactiveButtonText}>
                {activeTab === 'items' ? 'Mark Inactive' : 'Deactivate'}
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  headerSafeArea: {
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  headerTitle: {
    color: '#000',
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
    backButton: {
      padding: 8,
    },
    headerRight: {
      width: 40,
    },
    tabContainer: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: '#e0e0e0',
      backgroundColor: '#fff',
    },
    tab: {
      flex: 1,
      paddingVertical: 16,
      alignItems: 'center',
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },
  activeTab: {
    borderBottomColor: '#c6040a',
    backgroundColor: '#FFF5F5',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#c6040a',
    fontWeight: '700',
  },
  lockedTab: {
    opacity: 0.6,
  },
  lockedTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  lockedTabText: {
    color: '#999',
  },
  lockIcon: {
    marginLeft: 0,
  },
    searchContainer: {
      padding: 10,
      backgroundColor: '#fff',
    },
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#f5f5f5',
      borderRadius: 8,
      paddingHorizontal: 12,
      height: 40,
    },
    searchIcon: {
      marginRight: 8,
    },
    searchInput: {
      flex: 1,
      height: '100%',
      color: '#333',
      fontSize: 14,
    },
    selectAllContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      backgroundColor: '#fff',
      borderBottomWidth: 1,
      borderBottomColor: '#e0e0e0',
    },
    selectAllButton: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    selectAllText: {
      marginLeft: 8,
      fontSize: 14,
      color: '#333',
    },
    selectedCount: {
      fontSize: 14,
      color: '#666',
    },
    itemsList: {
      flex: 1,
      backgroundColor: '#f5f5f5',
      paddingTop: 6,
    },
    itemCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#fff',
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      marginHorizontal: 16,
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 3,
    },
    itemInfo: {
      flex: 1,
    },
    itemName: {
      fontSize: 16,
      fontWeight: '500',
      color: '#333',
      marginBottom: 4,
    },
    itemSku: {
      fontSize: 12,
      color: '#666',
    },
  itemPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: '#c6040a',
    marginLeft: 'auto',
    marginRight: 12,
  },
    serviceDetails: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
    },
    serviceCategory: {
      fontSize: 12,
      color: '#666',
    },
    serviceDuration: {
      fontSize: 12,
      color: '#666',
      marginLeft: 4,
    },
    checkboxContainer: {
      padding: 8,
    },
    checkbox: {
      width: 20,
      height: 20,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: '#ccc',
      justifyContent: 'center',
      alignItems: 'center',
    },
    checkboxSelected: {
      backgroundColor: '#c6040a',
      borderColor: '#c6040a',
    },
    footerSafeArea: {
      backgroundColor: '#fff',
      borderTopWidth: 1,
      borderTopColor: '#E0E0E0',
    },
    bottomButtons: {
      flexDirection: 'row',
      padding: 16,
      backgroundColor: '#fff',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 4,
    },
    button: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      marginHorizontal: 4,
    },
    cancelButton: {
      backgroundColor: '#f5f5f5',
      borderWidth: 1,
      borderColor: '#ddd',
    },
    markInactiveButton: {
      backgroundColor: '#c6040a',
      shadowColor: '#c6040a',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 3,
      elevation: 3,
    },
    cancelButtonText: {
      color: '#c6040a',
      fontSize: 16,
      fontWeight: '500',
    },
    markInactiveButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '500',
    },
  
});
