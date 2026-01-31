import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Modal, FlatList, ActivityIndicator } from 'react-native';
import { Switch } from 'react-native-paper';
import { Icon } from 'react-native-elements';
import * as ImagePicker from 'expo-image-picker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createExpense, getCurrentUserExpenses, type ExpenseRequestDTO, getAllExpenseItems, createExpenseItem, type ExpenseItemDTO, getAllExpenseCategories, type ExpenseCategoryDTO } from '../../../services/expenseService';
import { getUserData } from '../../../utils/auth';
import ExpenseCategoryModal from './_model/add-expense-category';
import { useAppAlert } from '../../../components/App_Components/AppAlertProvider';

export default function ExpenseScreen() {
    const params = useLocalSearchParams();
    const modeParam = (params?.mode as string) || 'create';
    const isViewMode = modeParam === 'view';
    const [isEditMode, setIsEditMode] = useState(modeParam === 'edit' || modeParam === 'create' ? true : false ? false : false);
    const [expenseNumber, setExpenseNumber] = useState('');
    const [expenseCategory, setExpenseCategory] = useState((params?.category as string) || '');
    const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);
    const [addCategoryModalVisible, setAddCategoryModalVisible] = useState(false);
    const [categories, setCategories] = useState<ExpenseCategoryDTO[]>([]);
    const [loadingCategories, setLoadingCategories] = useState(false);
    const [billedItems, setBilledItems] = useState([{ name: '', qty: '0', rate: '0', amount: '0' }]);
    const [gstEnabled, setGstEnabled] = useState(false);
    const [date, setDate] = useState(new Date());
    const [showPicker, setShowPicker] = useState(false);
    const [totalAmount, setTotalAmount] = useState(0.00);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [imageDescription, setImageDescription] = useState('');
    const [items, setItems] = useState<ExpenseItemDTO[]>([]);
    const { showAlert } = useAppAlert();
    const [loadingItems, setLoadingItems] = useState(false);
    const [saving, setSaving] = useState(false);
    const [itemSearchVisible, setItemSearchVisible] = useState<number | null>(null);
    const [itemSearchQuery, setItemSearchQuery] = useState('');
    const [selectedItemIds, setSelectedItemIds] = useState<Map<number, number>>(new Map()); // index -> itemId
    const [addItemModalVisible, setAddItemModalVisible] = useState(false);
    const [newItemName, setNewItemName] = useState('');
    const [addingItem, setAddingItem] = useState(false);

    // Generate auto expense number (around 5 characters)
    const generateExpenseNumber = async (selectedDate?: Date) => {
        try {
            const expenses = await getCurrentUserExpenses();

            // Find the highest number from all expenses
            let maxNum = 0;

            expenses.forEach(exp => {
                // Extract number from formats like "E0001", "E123", "EXP1", etc.
                const match = exp.expenseNo.match(/\d+$/);
                if (match) {
                    const num = parseInt(match[0], 10);
                    if (!isNaN(num) && num > maxNum) {
                        maxNum = num;
                    }
                }
            });

            // Generate next number in format: E + 4 digits (e.g., E0001, E0002)
            const nextNum = (maxNum + 1).toString().padStart(4, '0');
            return `E${nextNum}`;
        } catch (error) {
            console.error('Error generating expense number:', error);
            // Fallback: use timestamp last 4 digits
            const timestamp = Date.now().toString().slice(-4);
            return `E${timestamp}`;
        }
    };

    // Load items and categories on mount
    useEffect(() => {
        loadItems();
        loadCategories();
        // Auto-generate expense number on create mode
        if (modeParam === 'create' && !expenseNumber) {
            generateExpenseNumber().then(num => setExpenseNumber(num));
        }
    }, []);

    // Prefill in view mode (load from API)
    useEffect(() => {
        if (isViewMode && params?.expenseId) {
            loadExpenseForView(params.expenseId as string);
        }
        // when view mode, disable editing until user taps Edit
        if (isViewMode) {
            setIsEditMode(false);
        }
    }, [params?.expenseId]);

    const loadItems = async () => {
        try {
            setLoadingItems(true);
            const itemsList = await getAllExpenseItems();
            setItems(itemsList);
        } catch (error) {
            console.error('Error loading expense items:', error);
        } finally {
            setLoadingItems(false);
        }
    };

    const loadCategories = async () => {
        try {
            setLoadingCategories(true);
            const categoriesList = await getAllExpenseCategories();
            setCategories(categoriesList);
        } catch (error) {
            console.error('Error loading expense categories:', error);
        } finally {
            setLoadingCategories(false);
        }
    };

    const loadExpenseForView = async (expenseId: string) => {
        try {
            // For now, we'll need to fetch all expenses and find the one with matching expenseNo
            // When backend adds GET by ID, we can use that
            const expenses = await getCurrentUserExpenses();
            const expense = expenses.find((e) => e.expenseNo === expenseId);
            if (expense) {
                setExpenseNumber(expense.expenseNo);
                setExpenseCategory(expense.category);
                setDate(new Date(expense.expenseDate));
                // Find item name
                const item = items.find((i) => i.id === expense.itemId);
                setBilledItems([{
                    name: item?.itemName || '',
                    qty: expense.quantity.toString(),
                    rate: expense.rate.toString(),
                    amount: expense.amount.toString(),
                }]);
                setTotalAmount(expense.amount);
                setPaymentType(expense.cash ? 'Cash' : expense.cheque ? 'Cheque' : '');
            }
        } catch (error) {
            console.error('Error loading expense:', error);
        }
    };
    // Date Change
    const handleDateChange = async (event: any, selectedDate?: Date) => {
        setShowPicker(false);
        if (selectedDate) {
            setDate(selectedDate);
            // Regenerate expense number if in create mode (since number includes date)
            if (modeParam === 'create') {
                const newExpenseNumber = await generateExpenseNumber(selectedDate);
                setExpenseNumber(newExpenseNumber);
            }
        }
    };

    // Add New Item
    const handleAddItem = () => {
        setBilledItems([...billedItems, { name: '', qty: '0', rate: '0', amount: '0' }]);
    };

    // Delete Item
    const handleDeleteItem = (index: number) => {
        const updatedItems = billedItems.filter((_, i) => i !== index);
        setBilledItems(updatedItems);
        recalcTotal(updatedItems);
    };

    // Recalculate Total
    const recalcTotal = (items: typeof billedItems) => {
        const sum = items.reduce((acc, item) => acc + parseFloat(item.amount || '0'), 0);
        setTotalAmount(sum);
    };

    // Handle Item Change
    const handleItemChange = (index: number, field: 'name' | 'qty' | 'rate', value: string) => {
        const newItems = [...billedItems];
        newItems[index][field] = value;
        if (field === 'name') {
            // Clear itemId when name changes
            const newMap = new Map(selectedItemIds);
            newMap.delete(index);
            setSelectedItemIds(newMap);
        } else {
            const qty = parseFloat(newItems[index].qty) || 0;
            const rate = parseFloat(newItems[index].rate) || 0;
            newItems[index].amount = (qty * rate).toFixed(2);
        }
        setBilledItems(newItems);
        recalcTotal(newItems);
    };

    // Handle item selection
    const handleSelectItem = (index: number, item: ExpenseItemDTO) => {
        const newItems = [...billedItems];
        newItems[index].name = item.itemName;
        const newMap = new Map(selectedItemIds);
        if (item.id) {
            newMap.set(index, item.id);
        }
        setSelectedItemIds(newMap);
        setItemSearchVisible(null);
        setItemSearchQuery('');
    };

    // Handle "Add Item" option
    const handleAddItemOption = () => {
        setItemSearchVisible(null);
        setItemSearchQuery('');
        setAddItemModalVisible(true);
    };

    // Save new expense item
    const handleSaveNewItem = async () => {
        if (!newItemName.trim()) {
            showAlert({
                type: 'error',
                title: 'Error',
                message: 'Please enter an item name',
            });
            return;
        }

        try {
            setAddingItem(true);
            const newItem: ExpenseItemDTO = {
                itemName: newItemName.trim(),
            };

            const createdItem = await createExpenseItem(newItem);

            // Add to items list
            setItems([...items, createdItem]);

            // Select the newly created item for the current index
            if (itemSearchVisible !== null) {
                handleSelectItem(itemSearchVisible, createdItem);
            }

            setNewItemName('');
            setAddItemModalVisible(false);
            showAlert({
                type: 'success',
                title: 'Success',
                message: `Item "${createdItem.itemName}" created successfully!`,
            });
        } catch (error: any) {
            console.error('Error creating expense item:', error);
            const errorMessage = error.message || 'Failed to create item. Please try again.';
            showAlert({
                type: 'error',
                title: 'Error',
                message: errorMessage,
            });
        } finally {
            setAddingItem(false);
        }
    };

    // Filter items for search
    const getFilteredItems = () => {
        if (!itemSearchQuery.trim()) return items;
        const query = itemSearchQuery.toLowerCase();
        return items.filter((item) => item.itemName.toLowerCase().includes(query));
    };

    // Save expense
    const handleSaveExpense = async () => {
        // Auto-generate expense number if not set
        let finalExpenseNumber = expenseNumber;
        if (!finalExpenseNumber.trim()) {
            finalExpenseNumber = await generateExpenseNumber();
            setExpenseNumber(finalExpenseNumber);
        }
        if (!expenseCategory) {
            showAlert({
                type: 'error',
                title: 'Error',
                message: 'Please select an expense category',
            });
            return;
        }
        if (billedItems.length === 0 || billedItems.every((item) => !item.name.trim())) {
            showAlert({
                type: 'error',
                title: 'Error',
                message: 'Please add at least one item',
            });
            return;
        }

        try {
            setSaving(true);
            const userData = await getUserData();
            if (!userData?.id) {
                showAlert({
                    type: 'error',
                    title: 'Error',
                    message: 'User not authenticated',
                });
                return;
            }

            // Note: Backend create endpoint is currently commented out
            // This code is prepared for when it's enabled
            const validItems = billedItems.filter((item) => {
                const itemId = selectedItemIds.get(billedItems.indexOf(item));
                return itemId && item.name.trim() && parseFloat(item.qty) > 0 && parseFloat(item.rate) > 0;
            });

            if (validItems.length === 0) {
                showAlert({
                    type: 'error',
                    title: 'Error',
                    message: 'Please ensure all items have valid item selection, quantity, and rate',
                });
                return;
            }

            // Create expense for each item (backend expects one item per expense)
            const expensePromises = validItems.map(async (item, idx) => {
                // Find the original index in billedItems
                const originalIndex = billedItems.findIndex((bi) => bi === item);
                const itemId = selectedItemIds.get(originalIndex);
                if (!itemId) {
                    // Try to find item by name as fallback
                    const foundItem = items.find((i) => i.itemName.toLowerCase() === item.name.toLowerCase().trim());
                    if (!foundItem || !foundItem.id) {
                        throw new Error(`Item "${item.name}" not found. Please select from the list.`);
                    }
                    return { itemId: foundItem.id, item };
                }
                return { itemId, item };
            }).map(async (itemDataPromise, idx) => {
                const { itemId, item } = await itemDataPromise;

                if (!itemId) {
                    throw new Error(`Item ID is required for item "${item.name}"`);
                }

                const qty = parseFloat(item.qty) || 0;
                const rate = parseFloat(item.rate) || 0;
                const amount = parseFloat(item.amount) || 0;

                // Ensure quantity and rate are greater than 0
                if (qty <= 0) {
                    throw new Error(`Quantity must be greater than 0 for item "${item.name}"`);
                }
                if (rate <= 0) {
                    throw new Error(`Rate must be greater than 0 for item "${item.name}"`);
                }

                const expenseData: ExpenseRequestDTO = {
                    expenseNo: `${finalExpenseNumber}${validItems.length > 1 ? `-${idx + 1}` : ''}`,
                    itemId: itemId,
                    expenseDate: date.toISOString().split('T')[0], // Format: YYYY-MM-DD
                    category: expenseCategory,
                    description: (imageDescription || item.name).trim() || 'Expense',
                    checkNo: paymentType === 'Cheque' ? finalExpenseNumber : undefined,
                    cash: paymentType === 'Cash' ? amount : undefined,
                    cheque: paymentType === 'Cheque' ? amount : undefined,
                    quantity: qty,
                    rate: rate,
                    userId: userData.id,
                };

                console.log('Sending expense data:', JSON.stringify(expenseData, null, 2));
                return createExpense(expenseData);
            });

            await Promise.all(expensePromises);
            showAlert({
                type: 'success',
                title: 'Success',
                message: 'Expense saved successfully',
                primaryLabel: 'OK',
                onPrimaryPress: () => router.back(),
            });
        } catch (error: any) {
            console.error('Error saving expense:', error);
            console.error('Error response:', error.response);
            console.error('Error response data:', error.response?.data);

            let errorMessage = 'Failed to save expense. Please try again.';
            if (error.response?.data) {
                errorMessage = typeof error.response.data === 'string'
                    ? error.response.data
                    : JSON.stringify(error.response.data);
            } else if (error.message) {
                errorMessage = error.message;
            }

            showAlert({
                type: 'error',
                title: 'Error',
                message: errorMessage,
            });
        } finally {
            setSaving(false);
        }
    };

    // Handle category created callback
    const handleCategoryCreated = (newCategory: ExpenseCategoryDTO) => {
        // Reload categories to get the updated list
        loadCategories();
        // Optionally auto-select the newly created category
        setExpenseCategory(newCategory.categoryName);
    };

    // Reload items after adding new item
    useEffect(() => {
        if (!addItemModalVisible && newItemName === '') {
            // Reload items when modal closes after successful save
            loadItems();
        }
    }, [addItemModalVisible]);
    const [paymentType, setPaymentType] = useState('');
    const [paymentMenuVisible, setPaymentMenuVisible] = useState(false);


    return (
        <SafeAreaView style={styles.safeArea} edges={["top"]}>
            {/* HEADER */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
                    <Icon name="arrow-left" type="feather" size={24} color="#000" />
                </TouchableOpacity>

                <Text style={styles.headerTitle}>Expense</Text>

                <View style={styles.headerRight}>
                    <View style={styles.gstToggle}>
                        <Text style={styles.gstText}>GST</Text>
                        <Switch
                            value={gstEnabled}
                            onValueChange={setGstEnabled}
                            thumbColor={gstEnabled ? '#2576E0' : '#f4f3f4'}
                            trackColor={{ false: '#ccc', true: '#9CC3F9' }}
                        />
                    </View>
                    <TouchableOpacity onPress={() => router.push('/Transaction_Settings' as any)} activeOpacity={0.7}>
                        <Icon name="settings" type="feather" size={22} color="#000" style={{ marginLeft: 10 }} />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>

                {/* Expense No and Date in same row */}
                <View style={styles.inputCard}>
                    <View style={styles.expenseNumberDateRow}>
                        <View style={styles.expenseNumberContainer}>
                            <Text style={styles.label}>Expense No.</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Auto-generated"
                                placeholderTextColor="#999"
                                value={expenseNumber}
                                editable={false}
                            />
                        </View>
                        <View style={styles.dateContainer}>
                            <Text style={styles.label}>Date</Text>
                            <TouchableOpacity
                                style={styles.datePickerButton}
                                onPress={() => isEditMode && setShowPicker(true)}
                                disabled={!isEditMode}
                            >
                                <Text style={styles.dateText}>{date.toLocaleDateString()}</Text>
                                {isEditMode && <Ionicons name="calendar-outline" size={18} color="#2576E0" style={{ marginLeft: 6 }} />}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                {showPicker && (
                    <DateTimePicker value={date} mode="date" display="default" onChange={handleDateChange} />
                )}

                {/* Expense Category Dropdown */}
                <View style={styles.inputCard}>
                    <Text style={styles.label}>Expense Category</Text>
                    <TouchableOpacity style={styles.dropdown} onPress={() => isEditMode && setCategoryMenuVisible(true)}>
                        <Text style={{ color: expenseCategory ? '#000' : '#999', fontSize: 15, fontWeight: '500' }}>
                            {expenseCategory || 'Select expense category'}
                        </Text>
                        <Icon name="chevron-down" type="feather" size={18} color="#666" />
                    </TouchableOpacity>
                </View>

                {/* Category List Modal */}
                <Modal visible={categoryMenuVisible} transparent animationType="fade">
                    <TouchableOpacity
                        style={styles.overlay}
                        activeOpacity={1}
                        onPressOut={() => setCategoryMenuVisible(false)}
                    >
                        <View style={styles.dropdownContainer}>
                            <View style={styles.dropdownHeader}>
                                <Text style={styles.headerTitleText}>Showing Expenses</Text>
                                <TouchableOpacity
                                    onPress={() => {
                                        setAddCategoryModalVisible(true);
                                        setCategoryMenuVisible(false);
                                    }}
                                    style={styles.addButton}
                                >
                                    <Icon name="plus" type="feather" color="#2576E0" size={16} />
                                    <Text style={styles.addButtonText}>Add Category</Text>
                                </TouchableOpacity>
                            </View>

                            {loadingCategories ? (
                                <ActivityIndicator size="small" color="#2576E0" style={{ marginVertical: 20 }} />
                            ) : (
                                <FlatList
                                    data={categories}
                                    keyExtractor={(item, index) => {
                                        if (item.id) {
                                            return `category-${item.id}`;
                                        }
                                        if (item.categoryName) {
                                            return `category-${item.categoryName}-${index}`;
                                        }
                                        return `category-${index}`;
                                    }}
                                    renderItem={({ item }) => (
                                        <TouchableOpacity
                                            style={styles.item}
                                            onPress={() => {
                                                setExpenseCategory(item.categoryName);
                                                setCategoryMenuVisible(false);
                                            }}
                                        >
                                            <Text style={styles.itemText}>{item.categoryName}</Text>
                                            <Text style={[styles.itemText, { fontSize: 12, color: '#999', marginLeft: 8 }]}>
                                                ({item.expenseType})
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                    ListEmptyComponent={
                                        <Text style={{ padding: 20, textAlign: 'center', color: '#999' }}>
                                            No categories found. Add a new category to get started.
                                        </Text>
                                    }
                                />
                            )}
                        </View>
                    </TouchableOpacity>
                </Modal>

                {/* Add Category Modal - Using ExpenseCategoryModal Component */}
                <ExpenseCategoryModal
                    visible={addCategoryModalVisible}
                    onClose={() => setAddCategoryModalVisible(false)}
                    onCategoryCreated={handleCategoryCreated}
                />

                {/* Billed Items */}
                <View style={styles.billedItemsCard}>
                    <Text style={styles.subtitle}>Billed Items</Text>
                    <View style={styles.tableHeader}>
                        <Text style={[styles.tableCol, { flex: 1.5 }]}>Item</Text>
                        <Text style={styles.tableCol}>Qty</Text>
                        <Text style={styles.tableCol}>Rate</Text>
                        <Text style={styles.tableCol}>Amt</Text>
                        <Text style={[styles.tableCol, { width: 24 }]}></Text>
                    </View>

                    {billedItems.map((item, index) => (
                        <View style={styles.row} key={index}>
                            <TouchableOpacity
                                style={[styles.cell, { flex: 1.5 }]}
                                onPress={() => isEditMode && setItemSearchVisible(index)}
                                disabled={!isEditMode}
                            >
                                <Text style={{ color: item.name ? '#000' : '#999' }}>
                                    {item.name || 'Select'}
                                    {isEditMode && <Icon name="chevron-down" type="feather" size={12} color="#999" />}
                                </Text>
                            </TouchableOpacity>
                            <TextInput
                                style={styles.cell}
                                keyboardType="numeric"
                                value={item.qty}
                                editable={isEditMode}
                                onChangeText={(text) => handleItemChange(index, 'qty', text)}
                            />
                            <TextInput
                                style={styles.cell}
                                keyboardType="numeric"
                                value={item.rate}
                                editable={isEditMode}
                                onChangeText={(text) => handleItemChange(index, 'rate', text)}
                            />
                            <TextInput style={styles.cell} value={item.amount} editable={false} />
                            {isEditMode && (
                                <TouchableOpacity onPress={() => handleDeleteItem(index)} style={{ width: 24, alignItems: 'center' }}>
                                    <Icon name="trash" type="feather" size={20} color="#E53935" />
                                </TouchableOpacity>
                            )}
                        </View>
                    ))}
                </View>

                {/* Item Search Modal */}
                {itemSearchVisible !== null && (
                    <Modal visible={itemSearchVisible !== null} transparent animationType="fade">
                        <TouchableOpacity
                            style={styles.overlay}
                            activeOpacity={1}
                            onPressOut={() => {
                                setItemSearchVisible(null);
                                setItemSearchQuery('');
                            }}
                        >
                            <View style={styles.dropdownContainer}>
                                <Text style={[styles.headerTitleText, { marginBottom: 10 }]}>Select Item</Text>
                                <TextInput
                                    style={[styles.input, { marginBottom: 10 }]}
                                    placeholder="Search items..."
                                    value={itemSearchQuery}
                                    onChangeText={setItemSearchQuery}
                                    autoFocus
                                />
                                {loadingItems ? (
                                    <ActivityIndicator size="small" color="#2576E0" />
                                ) : (
                                    <>
                                        <FlatList
                                            data={getFilteredItems()}
                                            keyExtractor={(item, index) => {
                                                if (item.id) {
                                                    return `expense-item-${item.id}`;
                                                }
                                                if (item.itemName) {
                                                    return `expense-item-${item.itemName}-${index}`;
                                                }
                                                return `expense-item-${index}`;
                                            }}
                                            renderItem={({ item: itemOption }) => (
                                                <TouchableOpacity
                                                    style={styles.item}
                                                    onPress={() => handleSelectItem(itemSearchVisible!, itemOption)}
                                                >
                                                    <Text style={styles.itemText}>{itemOption.itemName}</Text>
                                                </TouchableOpacity>
                                            )}
                                            ListEmptyComponent={
                                                <Text style={{ padding: 20, textAlign: 'center', color: '#999' }}>
                                                    No items found
                                                </Text>
                                            }
                                            contentContainerStyle={{ paddingBottom: 0 }}
                                            style={{ maxHeight: 250 }}
                                        />
                                        {/* Add Item Option */}
                                        <View style={styles.addItemSeparator} />
                                        <TouchableOpacity
                                            style={styles.addItemButton}
                                            onPress={handleAddItemOption}
                                            activeOpacity={0.7}
                                        >
                                            <View style={styles.addItemButtonContent}>
                                                <Icon name="plus" type="feather" size={20} color="#2576E0" />
                                                <Text style={styles.addItemButtonText}>
                                                    Add New Item
                                                </Text>
                                            </View>
                                        </TouchableOpacity>
                                    </>
                                )}
                            </View>
                        </TouchableOpacity>
                    </Modal>
                )}

                {/* Add New Item Modal */}
                <Modal visible={addItemModalVisible} transparent animationType="fade">
                    <TouchableOpacity
                        style={styles.overlay}
                        activeOpacity={1}
                        onPressOut={() => {
                            if (!addingItem) {
                                setAddItemModalVisible(false);
                                setNewItemName('');
                            }
                        }}
                    >
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Add Expense Item</Text>
                                <TouchableOpacity
                                    onPress={() => {
                                        if (!addingItem) {
                                            setAddItemModalVisible(false);
                                            setNewItemName('');
                                        }
                                    }}
                                    disabled={addingItem}
                                >
                                    <Icon name="x" type="feather" size={24} color="#000" />
                                </TouchableOpacity>
                            </View>

                            <Text style={styles.label}>Item Name</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Enter item name"
                                placeholderTextColor="#999"
                                value={newItemName}
                                onChangeText={setNewItemName}
                                editable={!addingItem}
                                autoCapitalize="words"
                            />

                            <View style={styles.modalButtons}>
                                <TouchableOpacity
                                    style={[styles.modalButton, { borderColor: '#2576E0' }]}
                                    onPress={() => {
                                        if (!addingItem) {
                                            setAddItemModalVisible(false);
                                            setNewItemName('');
                                        }
                                    }}
                                    disabled={addingItem}
                                >
                                    <Text style={{ color: '#2576E0', fontWeight: '600' }}>CANCEL</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.modalButton, { backgroundColor: '#2576E0', opacity: addingItem ? 0.6 : 1 }]}
                                    onPress={handleSaveNewItem}
                                    disabled={addingItem}
                                >
                                    {addingItem ? (
                                        <ActivityIndicator size="small" color="#fff" />
                                    ) : (
                                        <Text style={{ color: '#fff', fontWeight: '600' }}>SAVE</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </TouchableOpacity>
                </Modal>

                {isEditMode && (
                    <TouchableOpacity
                        onPress={handleAddItem}
                        style={styles.addItemButtonContainer}
                        activeOpacity={0.7}
                    >
                        <Icon name="plus" type="feather" size={18} color="#2576E0" />
                        <Text style={styles.addItem}>Add Row</Text>
                    </TouchableOpacity>
                )}
                <View style={styles.totalAmountCard}>
                    <View style={styles.totalAmountRow}>
                        <Text style={styles.totalLabel}>Total Amount</Text>
                        <TextInput
                            style={styles.totalAmountInput}
                            keyboardType="numeric"
                            value={totalAmount === 0 ? "0" : totalAmount.toString()}
                            editable={isEditMode}
                            onChangeText={(text) => setTotalAmount(parseFloat(text) || 0)}
                        />
                    </View>
                </View>

                {/* Show payment section only when total > 0 */}
                {totalAmount > 0 && (
                    <>
                        <View style={styles.paymentCard}>
                            {/* Payment Type */}
                            <Text style={styles.label}>Payment Type</Text>
                            <TouchableOpacity
                                style={styles.dropdown}
                                onPress={() => isEditMode && setPaymentMenuVisible(true)}
                            >
                                <Icon name="credit-card" type="feather" size={18} color="#2576E0" />
                                <Text style={{ marginLeft: 8, color: paymentType ? '#000' : '#999', flex: 1, fontSize: 15, fontWeight: '500' }}>
                                    {paymentType || 'Select Payment Type'}
                                </Text>
                                <Icon name="chevron-down" type="feather" size={18} color="#666" />
                            </TouchableOpacity>

                            {/* Payment Type Modal */}
                            <Modal visible={paymentMenuVisible} transparent animationType="fade">
                                <TouchableOpacity
                                    style={styles.overlay}
                                    activeOpacity={1}
                                    onPressOut={() => setPaymentMenuVisible(false)}
                                >
                                    <View style={styles.dropdownContainer}>
                                        <Text style={[styles.headerTitleText, { marginBottom: 10 }]}>Select Payment Type</Text>

                                        {['Cash', 'Cheque', 'UPI'].map((type) => (
                                            <TouchableOpacity
                                                key={type}
                                                style={styles.item}
                                                onPress={() => {
                                                    setPaymentType(type);
                                                    setPaymentMenuVisible(false);
                                                }}
                                            >

                                                <Text style={styles.itemText}>{type}</Text>
                                            </TouchableOpacity>
                                        ))}
                                        <TouchableOpacity style={{ marginTop: 10 }}>
                                            <Text style={{ color: '#2576E0', fontWeight: 'bold' }}>+ Add Bank A/C</Text>
                                        </TouchableOpacity >
                                    </View>
                                </TouchableOpacity>
                            </Modal>


                            <Text style={styles.label}>Payment Ref No.</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Reference No."
                                placeholderTextColor="#999"
                                editable={isEditMode}
                            />

                            {isEditMode && (
                                <TouchableOpacity style={{ marginTop: 8 }} onPressOut={() => setPaymentMenuVisible(true)}>
                                    <Text style={{ color: '#2576E0', fontWeight: 'bold' }}>+ Add Payment Type</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        <View style={styles.descriptionCard}>
                            <Text style={styles.label}>Description</Text>
                            {/* Description + Image Row */}
                            <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 8 }}>
                                <TextInput
                                    style={[styles.input, { flex: 1, height: 80, textAlignVertical: 'top' }]}
                                    placeholder="Add Note"
                                    placeholderTextColor="#999"
                                    multiline
                                    editable={isEditMode}
                                />

                                {/* Image picker with description */}
                                <View style={{ alignItems: 'center', marginLeft: 8 }}>
                                    {isEditMode && (
                                        <TouchableOpacity
                                            onPress={async () => {
                                                const options = [
                                                    { label: 'Camera', value: 'camera' },
                                                    { label: 'Gallery', value: 'gallery' },
                                                    { label: 'Cancel', value: 'cancel' },
                                                ];

                                                // For image picker, we need to use Alert.alert as it supports promise-based pattern with multiple buttons
                                                // This is a special case where native Alert is more appropriate
                                                const choice = await new Promise<string | null>((resolve) => {
                                                    const buttons = [
                                                        { text: 'Camera', onPress: () => resolve('camera') },
                                                        { text: 'Gallery', onPress: () => resolve('gallery') },
                                                        { text: 'Cancel', onPress: () => resolve(null), style: 'cancel' as const },
                                                    ];
                                                    // Using Alert.alert here as it's required for promise-based image picker selection
                                                    // eslint-disable-next-line @typescript-eslint/no-var-requires
                                                    const { Alert } = require('react-native');
                                                    Alert.alert('Select Image Source', '', buttons);
                                                });

                                                if (!choice) return;

                                                const result =
                                                    choice === 'camera'
                                                        ? await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.7 })
                                                        : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, quality: 0.7 });

                                                if (!result.canceled && result.assets.length > 0) {
                                                    const imageUri = result.assets[0].uri;
                                                    setSelectedImage(imageUri);
                                                }
                                            }}
                                        >
                                            <View
                                                style={{
                                                    width: 60,
                                                    height: 60,
                                                    borderWidth: 1,
                                                    borderColor: '#ccc',
                                                    borderRadius: 8,
                                                    justifyContent: 'center',
                                                    alignItems: 'center',
                                                }}
                                            >
                                                <Icon name="image" type="feather" color="#2576E0" />
                                            </View>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </View>
                        </View>
                    </>
                )}

            </ScrollView>

            {/* Footer Buttons */}
            <SafeAreaView style={styles.footerSafeArea} edges={["bottom"]}>
                <View style={styles.footerButtons}>
                    {isEditMode ? (
                        <>
                            <TouchableOpacity
                                style={[styles.footerButton, { backgroundColor: '#eee' }]}
                                onPress={async () => {
                                    await handleSaveExpense();
                                    // Reset form for new expense
                                    const newExpenseNumber = await generateExpenseNumber();
                                    setExpenseNumber(newExpenseNumber);
                                    setBilledItems([{ name: '', qty: '0', rate: '0', amount: '0' }]);
                                    setTotalAmount(0);
                                    setPaymentType('');
                                    setImageDescription('');
                                    setSelectedImage(null);
                                    setSelectedItemIds(new Map());
                                }}
                                disabled={saving}
                                activeOpacity={0.7}
                            >
                                {saving ? (
                                    <ActivityIndicator size="small" color="#000" />
                                ) : (
                                    <Text style={{ color: '#000', fontWeight: 'bold' }}>Save & New</Text>
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.footerButton, { backgroundColor: '#c6040a' }]}
                                onPress={async () => {
                                    await handleSaveExpense();
                                    if (!saving) {
                                        setIsEditMode(false);
                                    }
                                }}
                                disabled={saving}
                                activeOpacity={0.7}
                            >
                                {saving ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={{ color: '#fff', fontWeight: 'bold' }}>Save</Text>
                                )}
                            </TouchableOpacity>
                        </>
                    ) : (
                        <>
                            <TouchableOpacity
                                style={[styles.footerButton, { backgroundColor: '#eee' }]}
                                onPress={() => setIsEditMode(true)}
                                activeOpacity={0.7}
                            >
                                <Text style={{ color: '#000', fontWeight: 'bold' }}>Edit</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.footerButton, { backgroundColor: '#c6040a' }]}
                                onPress={() => showAlert({
                                    type: 'info',
                                    title: 'Delete',
                                    message: 'Delete this expense?',
                                    primaryLabel: 'Delete',
                                    onPrimaryPress: () => router.back(),
                                    secondaryLabel: 'Cancel',
                                })}
                                activeOpacity={0.7}
                            >
                                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Delete</Text>
                            </TouchableOpacity>

                            {/* <TouchableOpacity 
                            style={[styles.footerButton, { backgroundColor: '#2576E0' }]} 
                            onPress={() => Alert.alert('Export', 'Exported as PDF')}
                            activeOpacity={0.7}
                        >
                            <Text style={{ color: '#fff', fontWeight: 'bold' }}>Export PDF</Text>
                        </TouchableOpacity> */}

                            <TouchableOpacity
                                style={[styles.footerButton, { backgroundColor: '#6c6cff' }]}
                                onPress={() => showAlert({
                                    type: 'success',
                                    title: 'Duplicate',
                                    message: 'Expense duplicated',
                                })}
                                activeOpacity={0.7}
                            >
                                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Duplicate</Text>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </SafeAreaView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#f5f7fa',
    },
    container: {
        flex: 1,
        backgroundColor: '#f5f7fa',
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 20,
        backgroundColor: '#f5f7fa',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        paddingHorizontal: 16,
        paddingVertical: 12,
        minHeight: 56,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#000',
        letterSpacing: 0.3,
    },
    headerRight: { flexDirection: 'row', alignItems: 'center' },
    gstToggle: { flexDirection: 'row', alignItems: 'center' },
    gstText: { fontSize: 14, fontWeight: '600', marginRight: 5, color: '#000' },
    title: { fontSize: 18, fontWeight: '700', marginBottom: 8, paddingVertical: 10, color: '#000' },
    subtitle: { fontSize: 16, fontWeight: '700', marginTop: 20, color: '#000' },
    input: {
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 12,
        padding: 12,
        marginTop: 8,
        backgroundColor: '#fff',
        fontSize: 15,
        color: '#000',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    dropdown: {
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 12,
        padding: 12,
        marginTop: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    overlay: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
    dropdownContainer: {
        backgroundColor: '#fff',
        marginHorizontal: 30,
        borderRadius: 16,
        padding: 16,
        maxHeight: 400,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    dropdownHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    headerTitleText: { fontSize: 15, fontWeight: '600', color: '#555' },
    addButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 },
    addButtonText: { color: '#2576E0', marginLeft: 4, fontWeight: '600' },
    item: {
        paddingVertical: 14,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        backgroundColor: '#fff',
    },
    itemText: { fontSize: 15, color: '#000', fontWeight: '500' },
    addItemSeparator: {
        height: 1,
        backgroundColor: '#e0e0e0',
        marginVertical: 8,
        marginHorizontal: -10,
    },
    addItemButton: {
        backgroundColor: '#f0f8ff',
        borderRadius: 8,
        paddingVertical: 14,
        paddingHorizontal: 12,
        marginTop: 4,
        borderWidth: 1,
        borderColor: '#2576E0',
        borderStyle: 'dashed',
    },
    addItemButtonContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    addItemButtonText: {
        fontSize: 16,
        color: '#2576E0',
        fontWeight: '600',
        marginLeft: 8,
    },
    tableHeader: {
        flexDirection: 'row',
        marginTop: 15,
        justifyContent: 'space-between',
        backgroundColor: '#f8f9fa',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 12,
        marginBottom: 8,
    },
    tableCol: { flex: 1, fontWeight: '700', fontSize: 14, textAlign: 'center', color: '#333' },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 6,
        backgroundColor: '#fff',
        borderRadius: 12,
        paddingVertical: 8,
        paddingHorizontal: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    cell: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        padding: 10,
        borderRadius: 8,
        textAlign: 'center',
        marginHorizontal: 2,
        backgroundColor: '#fff',
        fontSize: 14,
        color: '#000',
    },
    addItemButtonContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
        paddingVertical: 12,
        backgroundColor: '#f0f8ff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#2576E0',
        borderStyle: 'dashed',
        gap: 8,
    },
    addItem: {
        color: '#2576E0',
        fontWeight: '700',
        fontSize: 15,
    },
    total: {
        fontSize: 18,
        fontWeight: '700',
        marginTop: 12,
        color: '#000',
    },
    expenseNumberDateRow: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'flex-start',
    },
    expenseNumberContainer: {
        flex: 1,
    },
    dateContainer: {
        flex: 1,
    },
    datePickerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 12,
        marginTop: 8,
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
        justifyContent: 'space-between',
        minHeight: 48,
    },
    dateText: { fontSize: 15, color: '#000', fontWeight: '500' },

    modalBox: {
        backgroundColor: '#fff',
        marginHorizontal: 25,
        borderRadius: 16,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    modalContent: {
        backgroundColor: '#fff',
        marginHorizontal: 30,
        borderRadius: 16,
        padding: 20,
        maxWidth: '90%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    modalTitle: { fontSize: 18, fontWeight: '700', color: '#000' },
    label: {
        marginTop: 12,
        fontSize: 14,
        color: '#333',
        fontWeight: '600',
        marginBottom: 4,
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 24,
        gap: 12,
    },
    modalButton: {
        flex: 1,
        padding: 14,
        alignItems: 'center',
        borderRadius: 12,
        marginHorizontal: 0,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    expenseTypeList: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, marginTop: 5 },
    expenseTypeItem: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
    footerSafeArea: {
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#E0E0E0',
    },
    footerButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        paddingHorizontal: 16,
        paddingVertical: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 8,
    },
    footerButton: {
        flex: 1,
        marginHorizontal: 4,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 44,
    },
    totalAmountCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginTop: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    totalAmountRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
    },
    totalAmountInput: {
        fontSize: 20,
        fontWeight: '700',
        color: '#c6040a',
        textAlign: 'right',
        minWidth: 120,
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 8,
        backgroundColor: '#fff',
    },
    inputCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    billedItemsCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    paymentCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginTop: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    descriptionCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginTop: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },

});
