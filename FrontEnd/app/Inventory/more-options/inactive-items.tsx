import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    FlatList,
    Image,
    Platform,
    StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Icon } from 'react-native-elements';
import { useInventoryStatus, InventoryItem } from '../hooks/useInventoryStatus';

type BaseItem = {
    id: string;
    name: string;
    price: string;
    selected?: boolean;
};

type Item = BaseItem & {
    sku: string;
    image?: string;
};

type Service = BaseItem & {
    duration: string;
    category: string;
};

type TabType = 'items' | 'services';

interface InactiveItemsProps {
    isVisible: boolean;
    onClose: () => void;
    onMarkActivePress: () => void;
    onMarkInactivePress: () => void;
    onUnitsPress: () => void;
}

const InactiveItems: React.FC<InactiveItemsProps> = ({
    isVisible = true,
    onClose = () => { },
    onMarkActivePress = () => { },
    onMarkInactivePress = () => { },
    onUnitsPress = () => { },
}) => {
    const [activeTab, setActiveTab] = useState<TabType>('items');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedItems, setSelectedItems] = useState<string[]>([]);

    const [items, setItems] = useState<InventoryItem[]>([]);

    const { items: inventoryItems, loading, loadInactiveInventory, updateInventoryStatus } = useInventoryStatus();

    useEffect(() => {
        loadInactiveInventory();
    }, [loadInactiveInventory]);

    useEffect(() => {
        setItems(inventoryItems);
    }, [inventoryItems]);

    const toggleItemSelection = (id: string) => {
        setItems(prevItems =>
            prevItems.map(item =>
                item.id === id ? { ...item, selected: !item.selected } : item
            )
        );

        setSelectedItems(prev =>
            prev.includes(id)
                ? prev.filter(itemId => itemId !== id)
                : [...prev, id]
        );
    };

    const markSelectedActive = async () => {
        try {
            const selected = items.filter(i => i.selected);
            if (selected.length === 0) return;
            
            const selectedIds = selected.map(i => i.id);
            await updateInventoryStatus(selectedIds, true);
            await loadInactiveInventory();
        } catch (e: any) {
            alert(e.message || 'Failed to mark items active');
        }
    };

    const renderItem = ({ item }: { item: Item }) => (
        <TouchableOpacity
            style={[styles.itemCard, item.selected && styles.selectedItem]}
            onPress={() => toggleItemSelection(item.id)}
        >
            <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemSku}>{item.sku}</Text>
            </View>
            <Text style={styles.itemPrice}>₹{item.price}</Text>
            <View style={[styles.checkbox, item.selected && styles.checkboxSelected]}>
                {item.selected && <MaterialIcons name="check" size={16} color="#fff" />}
            </View>
        </TouchableOpacity>
    );

    // Removed the early return since we want to handle visibility through navigation

    return (
        <View style={styles.container}>
            {/* Header */}
            <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Icon name="arrow-back" size={24} color="#1a1a1a" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>
                        {activeTab === 'items' ? 'Inactive Items' : 'Inactive Services'}
                    </Text>
                    <View style={styles.headerRight} />
                </View>
            </SafeAreaView>

                {/* Tabs */}
                <View style={styles.tabsContainer}>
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
                        <MaterialIcons name="search" size={20} color="#999" />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search by name or SKU"
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                        />
                    </View>
                </View>

                {/* Items List */}
                <FlatList
                    data={items}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.itemsList}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <MaterialIcons name="inventory" size={48} color="#ccc" />
                            <Text style={styles.emptyStateText}>No inactive items found</Text>
                            <Text style={styles.emptyStateSubtext}>
                                Items marked as inactive will appear here
                            </Text>
                        </View>
                    }
                />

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
                            onPress={markSelectedActive}
                            disabled={!items.some(i => i.selected)}
                        >
                            <Text style={styles.markInactiveButtonText}>Mark as Active</Text>
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </View>
    );
};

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
        width: 40, // To balance the back button
    },
    tabsContainer: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: '#fff',
    },
    tab: {
        flex: 1,
        padding: 16,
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
        paddingVertical: 8,
    },
    searchInput: {
        flex: 1,
        marginLeft: 8,
        fontSize: 16,
        color: '#333',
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
        padding: 16,
        marginBottom: 12,
        borderRadius: 12,
        marginHorizontal: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
        elevation: 2,
    },
    selectedItem: {
        backgroundColor: '#f0f7ff',
        borderWidth: 1,
        borderColor: '#b3d9ff',
    },
    itemInfo: {
        flex: 1,
    },
    itemName: {
        fontSize: 16,
        color: '#333',
        marginBottom: 4,
    },
    itemSku: {
        fontSize: 14,
        color: '#666',
    },
    itemPrice: {
        fontSize: 16,
        fontWeight: '600',
        color: '#c6040a',
        marginLeft: 'auto',
        marginRight: 12,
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
    moreOptionsButton: {
        padding: 8,
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    emptyStateText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#666',
        marginTop: 16,
        textAlign: 'center',
    },
    emptyStateSubtext: {
        fontSize: 14,
        color: '#999',
        marginTop: 8,
        textAlign: 'center',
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
        padding: 16,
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
    cancelButtonText: {
        color: '#c6040a',
        fontSize: 16,
        fontWeight: '500',
    },
    markInactiveButton: {
        backgroundColor: '#c6040a',
        shadowColor: '#c6040a',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 3,
    },
    markInactiveButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '500',
    },
});

export default InactiveItems;