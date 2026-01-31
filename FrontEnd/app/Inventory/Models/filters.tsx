import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';
import { Icon } from 'react-native-elements';

type FilterType = 'category' | 'stock' | 'status' | null;

interface FiltersModalProps {
  visible: boolean;
  onClose: () => void;
  onApplyFilters: (filters: {
    category: string;
    stock: string;
    status: string;
  }) => void;
  selectedCategory: string;
  selectedStock: string;
  selectedStatus: string;
  categories?: string[]; // Dynamic categories from database
}

const FiltersModal: React.FC<FiltersModalProps> = ({
  visible,
  onClose,
  onApplyFilters,
  selectedCategory,
  selectedStock,
  selectedStatus,
  categories = [], // Default to empty array if not provided
}) => {
  const filterTabs = ['By Item Category', 'By Stock', 'By Status'];

  const [activeTab, setActiveTab] = useState('By Item Category');

  // Use dynamic categories from props, fallback to 'All' if empty
  // Use useMemo to recompute when categories prop changes
  const categoryOptions = useMemo(() => {
    return ['All', ...categories];
  }, [categories]);

  const filterOptions = useMemo(() => ({
    'By Item Category': categoryOptions,
    'By Stock': ['All', 'Low', 'In Stock'],
    'By Status': ['All', 'Available', 'Out of Stock'],
  }), [categoryOptions]);

  // Temporary selection states
  const [tempCategory, setTempCategory] = useState(selectedCategory);
  const [tempStock, setTempStock] = useState(selectedStock);
  const [tempStatus, setTempStatus] = useState(selectedStatus);

  // When modal is opened, reset temp states
  useEffect(() => {
    if (visible) {
      setTempCategory(selectedCategory);
      setTempStock(selectedStock);
      setTempStatus(selectedStatus);
    }
  }, [visible, selectedCategory, selectedStock, selectedStatus]);

  const tabKey = (tab: string): FilterType => {
    if (tab.includes('Category')) return 'category';
    if (tab.includes('Stock')) return 'stock';
    if (tab.includes('Status')) return 'status';
    return null;
  };

  const handleSelect = (value: string) => {
    const key = tabKey(activeTab);
    if (key === 'category') {
      setTempCategory(value);
    } else if (key === 'stock') {
      setTempStock(value);
    } else if (key === 'status') {
      setTempStatus(value);
    }
  };

  const getSelectedValue = (tab: string) => {
    const key = tabKey(tab);
    switch (key) {
      case 'category':
        return tempCategory;
      case 'stock':
        return tempStock;
      case 'status':
        return tempStatus;
      default:
        return 'All';
    }
  };

  const handleReset = () => {
    setTempCategory('All');
    setTempStock('All');
    setTempStatus('All');
  };

  const handleApply = () => {
    onApplyFilters({
      category: tempCategory,
      stock: tempStock,
      status: tempStatus,
    });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerText}>Filters</Text>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={22} color="#555" />
            </TouchableOpacity>
          </View>

          {/* Tabs and Options */}
          <View style={styles.tabSection}>
            {/* Left Tabs */}
            <View style={styles.tabs}>
              {filterTabs.map((tab) => (
                <TouchableOpacity
                  key={tab}
                  style={[
                    styles.tabItem,
                    activeTab === tab && styles.activeTab,
                  ]}
                  onPress={() => setActiveTab(tab)}
                >
                  <Text
                    style={[
                      styles.tabText,
                      activeTab === tab && styles.activeTabText,
                    ]}
                  >
                    {tab}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Right Options */}
            <View style={styles.options}>
              <FlatList
                data={filterOptions[activeTab as keyof typeof filterOptions]}
                keyExtractor={(item) => item}
                renderItem={({ item }) => {
                  const selected = getSelectedValue(activeTab) === item;
                  return (
                    <TouchableOpacity
                      style={styles.optionRow}
                      onPress={() => handleSelect(item)}
                    >
                      <Text style={styles.optionText}>{item}</Text>
                      <View
                        style={[
                          styles.radioOuter,
                          selected && styles.radioOuterSelected,
                        ]}
                      >
                        {selected && <View style={styles.radioInner} />}
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </View>

          {/* Footer Buttons */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
              <Text style={styles.resetText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
              <Text style={styles.applyText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default FiltersModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  container: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '80%',
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomColor: '#ddd',
    borderBottomWidth: 1,
  },
  headerText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  tabSection: {
    flexDirection: 'row',
    paddingTop: 10,
  },
  tabs: {
    width: '40%',
    borderRightColor: '#eee',
    borderRightWidth: 1,
  },
  tabItem: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  activeTab: {
    backgroundColor: '#f0f4ff',
  },
  tabText: {
    fontSize: 14,
    color: '#555',
  },
  activeTabText: {
    color: '#1a1a1a',
    fontWeight: 'bold',
  },
  options: {
    flex: 1,
    paddingHorizontal: 16,
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f2f2f2',
  },
  optionText: {
    fontSize: 14,
    color: '#333',
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterSelected: {
    borderColor: '#c6040a',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#c6040a',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingHorizontal: 16,
  },
  resetBtn: {
    flex: 1,
    backgroundColor: '#f1f1f1',
    borderRadius: 30,
    paddingVertical: 12,
    marginRight: 10,
    alignItems: 'center',
  },
  applyBtn: {
    flex: 1,
    backgroundColor: '#c6040a',
    borderRadius: 30,
    paddingVertical: 12,
    marginLeft: 10,
    alignItems: 'center',
  },
  resetText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  applyText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
});
