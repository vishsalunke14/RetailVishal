import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Pressable,
  Alert,
} from 'react-native';
import { Icon } from 'react-native-elements';
import { router } from 'expo-router';
import { useCategories } from '../hooks/useCategories';
import LoadingSpinner from '../../../components/App_Components/LoadingSpinner';

interface CategorySelectorProps {
  visible: boolean;
  onClose: () => void;
  onApply: (selectedCategory: string | null) => void;
}

const CategorySelectorModal: React.FC<CategorySelectorProps> = ({
  visible,
  onClose,
  onApply,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const { categories, loading, fetchCategories } = useCategories();

  useEffect(() => {
    if (visible) {
      fetchCategories();
    }
  }, [visible, fetchCategories]);

  const handleAddNewCategory = () => {
    router.push('/Inventory/Models/add-category');
  };

  const handleApply = () => {
    onApply(selectedCategory);
    onClose();
  };

  const handleSelectCategory = (item: string) => {
    const isSelected = selectedCategory === item ? null : item;
    setSelectedCategory(isSelected);
  };

  const filteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalContainer}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Select Category</Text>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          {/* Search Input */}
          <View style={styles.searchContainer}>
            <Icon name="search" size={20} color="#666" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search Category"
              value={search}
              onChangeText={setSearch}
              placeholderTextColor="#999"
            />
          </View>

          {/* Add New Category */}
          <TouchableOpacity style={styles.addNewCategory} onPress={handleAddNewCategory}>
            <Text style={styles.addNewText}>Add New Category</Text>
            <Icon name="add" size={22} color="#c6040a" />
          </TouchableOpacity>

          {/* Loading Indicator */}
          {loading ? (
            <View style={{ alignItems: 'center', justifyContent: 'center', marginVertical: 40 }}>
              <LoadingSpinner size={100} />
            </View>
          ) : (
            <FlatList
              data={filteredCategories}
              keyExtractor={(item) => item.id.toString()}
              extraData={selectedCategory}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.categoryRow}
                  onPress={() => handleSelectCategory(item.name)}
                >
                  <Text style={styles.categoryText}>{item.name}</Text>
                  <View style={styles.checkbox}>
                    {selectedCategory === item.name && <View style={styles.checkboxSelected} />}
                  </View>
                </TouchableOpacity>
              )}
            />
          )}

          {/* Apply Button */}
          <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
            <Text style={styles.applyButtonText}>Apply</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default CategorySelectorModal;

// === STYLES ===
const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#00000055',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f3f4',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#333',
  },
  addNewCategory: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  addNewText: {
    color: '#c6040a',
    fontWeight: '600',
    fontSize: 16,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
  },
  categoryText: {
    fontSize: 16,
    color: '#333',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#999',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    width: 12,
    height: 12,
    backgroundColor: '#c6040a',
    borderRadius: 2,
  },
  applyButton: {
    backgroundColor: '#c6040a',
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: 'center',
    marginTop: 20,
  },
  applyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
