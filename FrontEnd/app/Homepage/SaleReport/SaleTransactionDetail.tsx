import { Feather, Ionicons, MaterialIcons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    BackHandler,
    FlatList,
    Modal,
    Platform,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { NavigationProp, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
// Assuming you have an update service function, e.g., updateSaleTransaction
import { getCustomers, getSuppliers } from "@/services/customerSupplierService";
import { deleteReport, getReportDetails, updateReport } from "@/services/reportService";
import { getUserData } from "@/utils/auth";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

type ParamList = {
    SaleTransactionDetail: {
        transactionId: number;
        selectedParty?: any;
    };
};

type itemData = {
    itemName: string;
    quantity: number;
    perItemPrice: number;
    tax: number;
    discount: number;
}

type salesData = {
    invoiceNo: string;
    date: string; // Assuming LocalDate maps to string in TypeScript
    customerName: string;
    customerPhoneNumber: string;
    customerEmail: string;
    customerBalance: number; // Assuming BigDecimal maps to number in TypeScript
    totalAmount: number;
    partyId?: number;
    receivedAmount: number;
    dueBalance: number;
    paymentType: string;
    supplyState: string;
    description: string;
    itemsDtoList: itemData[];
}

// Define a type for the navigation prop for better type safety
type SaleTransactionDetailNavigationProp = NavigationProp<ReactNavigation.RootParamList>;

/**
 * Reusable Header Component
 */
const ScreenHeader = ({ title, onBack, onShare, onMore }: { title: string; onBack: () => void; onShare: () => void; onMore: () => void; }) => (
    <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.headerBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="arrow-back" size={22} color="#374151" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
        <View style={styles.headerActions}>
            <TouchableOpacity style={styles.headerBtn} onPress={onShare}>
                <Feather name="share-2" size={20} color="#374151" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerBtn} onPress={onMore}>
                <Feather name="more-vertical" size={20} color="#374151" />
            </TouchableOpacity>
        </View>
    </View>
);

/**
 * Reusable Amount Details Component.
 */
const AmountDetails = ({ 
    data, 
    received, 
    onReceivedChange,
    isEditing,
    onReceivedAmountChange 
}: { 
    data: salesData; 
    received: boolean; 
    onReceivedChange: (value: boolean) => void;
    isEditing?: boolean;
    onReceivedAmountChange?: (text: string) => void;
}) => (
    <View style={styles.amountBox}>
        <View style={styles.amountRow}>
            <Text style={styles.amountLabel}>Total Amount</Text>
            <Text style={styles.amountValue}>₹ {data.totalAmount.toFixed(2)}</Text>
        </View>
        <View style={styles.amountRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity
                    style={styles.checkboxContainer}
                    onPress={() => onReceivedChange(!received)}
                    activeOpacity={0.7}
                    disabled={!isEditing}
                >
                    <View style={[styles.checkbox, received && styles.checkboxChecked]}>
                        {received && <View style={styles.checkboxTick} />}
                    </View>
                </TouchableOpacity>
                <Text style={styles.amountLabel}>Received Amount</Text>
            </View>
            {isEditing && onReceivedAmountChange ? (
                <TextInput
                    style={[styles.amountValue, styles.amountInput]}
                    value={String(data.receivedAmount === 0 && !isEditing  ? '' : data.receivedAmount)}
                    onChangeText={onReceivedAmountChange} // The handler will manage the input
                    keyboardType="decimal-pad" // Use decimal-pad for float values
                />
            ) : (
                <Text style={styles.amountValue}>₹ {data.receivedAmount.toFixed(2)}</Text>
            )}
        </View>
        <View style={styles.amountRow}>
            <Text style={[styles.amountLabel, { color: '#059669' }]}>Balance Due</Text>
            <Text style={[styles.amountValue, { color: '#059669' }]}>₹ {data.dueBalance.toFixed(2)}</Text>
        </View>
    </View>
);

/**
 * Reusable Detail Info Row
 */
const DetailInfoRow = ({ label, value, isEditing, onChangeText, isTouchable = false, onTouch, children }: { label: string; value: string; isEditing?: boolean; onChangeText?: (text: string) => void; isTouchable?: boolean; onTouch?: () => void; children?: React.ReactNode }) => {
    const content = (
        <>
            <Text>{value}</Text>
            {children}
        </>
    );
    if (isEditing && onChangeText) {
        return (
            <View style={{ flex: 1 }}>
                <Text style={styles.label}>{label}</Text>
                <TextInput style={styles.inputBox} value={value} onChangeText={onChangeText} />
            </View>
        );
    }
    return (
        <View style={{ flex: 1 }}>
            <Text style={styles.label}>{label}</Text>
            {isTouchable && isEditing ? (
                <TouchableOpacity style={styles.inputBoxRow} onPress={onTouch}>
                    {content}
                </TouchableOpacity>
            ) : (
                <View style={styles.inputBox}><Text>{value}</Text></View>
            )}
        </View>
    );
};

const indianStates = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
    "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
    "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
    "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim",
    "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
    "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir",
    "Ladakh", "Lakshadweep", "Puducherry"
];

const StateSelectionModal = ({ visible, onClose, onSelectState }: { visible: boolean; onClose: () => void; onSelectState: (state: string) => void; }) => {
    return (
        <Modal
            visible={visible}
            animationType="fade"
            transparent
            onRequestClose={onClose}
        >
            <TouchableOpacity style={modalStyles.overlay} activeOpacity={1} onPress={onClose}>
                <View style={modalStyles.sheet}>
                    <Text style={modalStyles.title}>Select State of Supply</Text>
                    <FlatList
                        data={indianStates}
                        keyExtractor={(item) => item}
                        renderItem={({ item }) => (
                            <TouchableOpacity style={modalStyles.item} onPress={() => onSelectState(item)}>
                                <Text style={modalStyles.itemText}>{item}</Text>
                            </TouchableOpacity>
                        )}
                        style={{ width: '100%' }}
                    />
                </View>
            </TouchableOpacity>
        </Modal>
    );
};

const paymentTypes = ["CASH", "CREDIT"];

const PaymentTypeSelectionModal = ({ visible, onClose, onSelectPaymentType }: { visible: boolean; onClose: () => void; onSelectPaymentType: (type: string) => void; }) => {
    return (
        <Modal
            visible={visible}
            animationType="fade"
            transparent
            onRequestClose={onClose}
        >
            <TouchableOpacity style={modalStyles.overlay} activeOpacity={1} onPress={onClose}>
                <View style={modalStyles.sheet}>
                    <Text style={modalStyles.title}>Select Payment Type</Text>
                    <FlatList
                        data={paymentTypes}
                        keyExtractor={(item) => item}
                        renderItem={({ item }) => (
                            <TouchableOpacity style={modalStyles.item} onPress={() => onSelectPaymentType(item)}>
                                <Text style={modalStyles.itemText}>{item}</Text>
                            </TouchableOpacity>
                        )}
                        style={{ width: '100%' }}
                    />
                </View>
            </TouchableOpacity>
        </Modal>
    );
};

const SaleTransactionDetail: React.FC = () => {
    const { showAlert } = useAppAlert();
    const navigation = useNavigation<SaleTransactionDetailNavigationProp>();
    const [received, setReceived] = useState(true);
    const [note, setNote] = useState("");
    const [showShareModal, setShowShareModal] = useState(false);
    const [showMoreModal, setShowMoreModal] = useState(false);
    const [showStateModal, setShowStateModal] = useState(false);
    const [showPaymentTypeModal, setShowPaymentTypeModal] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);

    const [isEditing, setIsEditing] = useState(false);
    const [editableData, setEditableData] = useState<salesData | null>(null);

    const [saleData, setSaleData] = useState<salesData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    // State for party search functionality
    const [userId, setUserId] = useState<number | null>(null);
    const [partySuggestions, setPartySuggestions] = useState<any[]>([]);
    const [showPartySuggestions, setShowPartySuggestions] = useState(false);
    const [isLoadingParties, setIsLoadingParties] = useState(false);
    const suppressNextPartyFetchRef = React.useRef(false);

    // 2. Initialize Route to get params
    const route = useRoute<RouteProp<ParamList, 'SaleTransactionDetail'>>();
    // Safe access to invoiceId (with a fallback just in case)
    const invoiceId = useMemo(() => route.params?.transactionId, [route.params?.transactionId]);

    // Listen for params from other screens (e.g., PartyFrom)
    useEffect(() => {
        if (route.params?.selectedParty && isEditing) {
            const { partyName, phoneNumber, balance, partyId } = route.params.selectedParty;
            setEditableData(prevData => {
                if (!prevData) return null;
                return {
                    ...prevData,
                    customerName: partyName,
                    customerPhoneNumber: phoneNumber || prevData.customerPhoneNumber,
                    customerBalance: balance !== undefined ? balance : prevData.customerBalance,
                };
            });
        }
    }, [route.params?.selectedParty, isEditing]);

    useEffect(() => {
        const backAction = () => {
            if (isEditing) {
                handleCancelEdit();
                return true; // This prevents the app from closing
            }
            return false; // This allows the default back action
        };

        const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);

        return () => backHandler.remove();
    }, [isEditing]);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const data = await getUserData();
                if (data?.id) {
                    setUserId(Number(data.id));
                }
            } catch (error) {
                console.error('Failed to load user data', error);
            }
        };
        fetchUser();
        // Skip fetching if invoiceId is not available.
        if (!invoiceId) {
            setError("No transaction ID provided.");
            setLoading(false);
            return;
        }

        const fetchData = async () => {
            setLoading(true);
            setError(null);

            // Handle missing ID: Turn off loading and exit
            if (!invoiceId) {
                console.error("No invoiceId found in route params");
                setLoading(false); 
                return;
            }

            try {
                // 3. Valid ID exists, fetch data
                const response = await getReportDetails(invoiceId);
                setSaleData(response);
                setEditableData(response); // Initialize editable data
                setNote(response.description || ""); // Initialize note state
            } catch (e) {
                console.error("Error fetching transaction details:", e);
                setError("Failed to fetch transaction details. Please try again.");
            } finally {
                // 4. Always turn off loading when done
                setLoading(false);
            }
        }
        
        fetchData();
    }, [invoiceId]);

    // Debounced search for parties/customers and suppliers
    useEffect(() => {
        if (suppressNextPartyFetchRef.current) {
            suppressNextPartyFetchRef.current = false;
            return;
        }

        const term = (editableData?.customerName || "").trim();
        if (!isEditing || !term || term.length < 1) {
            setPartySuggestions([]);
            setShowPartySuggestions(false);
            return;
        }

        if (!userId || !isEditing) return;

        const searchTimeout = setTimeout(async () => {
            setIsLoadingParties(true);
            try {
                const searchTermLower = term.toLowerCase();
                const [customers, suppliers] = await Promise.all([
                    getCustomers().catch(() => []),
                    getSuppliers().catch(() => [])
                ]);

                const filteredCustomers = (customers || []).filter((customer: any) =>
                    customer.name?.toLowerCase().includes(searchTermLower)
                ).map((customer: any) => ({
                    id: customer.id,
                    name: customer.name,
                    phone: customer.phone,
                    balance: customer.balance,
                    type: 'customer' as const
                }));

                const filteredSuppliers = (suppliers || []).filter((supplier: any) =>
                    supplier.name?.toLowerCase().includes(searchTermLower)
                ).map((supplier: any) => ({
                    id: supplier.id,
                    name: supplier.name,
                    phone: supplier.phone,
                    balance: supplier.openingBalance,
                    type: 'supplier' as const
                }));

                const combined = [...filteredCustomers, ...filteredSuppliers].sort((a, b) =>
                    a.name.localeCompare(b.name)
                );

                setPartySuggestions(combined);
                setShowPartySuggestions(combined.length > 0);
            } catch (error) {
                console.error('Error searching parties:', error);
            } finally {
                setIsLoadingParties(false);
            }
        }, 300);

        return () => clearTimeout(searchTimeout);
    }, [editableData?.customerName, userId]);

   const handleUpdate = async () => {
        if (!editableData) return;
        setIsSaving(true);
        try {
            // 1. Ensure the value is a valid number
            const cleanReceivedAmount = parseFloat(String(editableData.receivedAmount)) || 0;
            
            // 2. Create the final object with the number type
            const finalData = {
                ...editableData,
                receivedAmount: cleanReceivedAmount,
                // Recalculate due balance to be safe
                dueBalance: editableData.totalAmount - cleanReceivedAmount
            };
            
            await updateReport(invoiceId!, finalData);
            
            // 3. Update BOTH states with the clean number data
            setSaleData(finalData); 
            setEditableData(finalData); // <--- This fixes the crash
            
            setIsEditing(false); 
        } catch (e) {
            console.error("Error updating transaction:", e);
            showAlert({
              type: 'error',
              title: 'Update Failed',
              message: 'An error occurred while updating the transaction. Please try again.',
            });
        } finally {
            setIsSaving(false);
        }
    };

    const handleCancelEdit = () => {
        setEditableData(saleData); // Revert changes
        setIsEditing(false);
    };

    const handleStateSelect = (state: string) => {
        if (editableData) {
            setEditableData({ ...editableData, supplyState: state });
        }
        setShowStateModal(false);
    };

    const handlePaymentTypeSelect = (type: string) => {
        if (editableData) {
            setEditableData({ ...editableData, paymentType: type });
        }
        setShowPaymentTypeModal(false);
    };

    const handlePartySelect = (party: any) => {
        suppressNextPartyFetchRef.current = true;
        if (editableData) {
            setEditableData({
                ...editableData,
                customerName: party.name || '',
                customerPhoneNumber: party.phone || editableData.customerPhoneNumber,
                customerBalance: party.balance != null ? Number(party.balance) : editableData.customerBalance,
                partyId: party.id,
            });
        }
        setShowPartySuggestions(false);
        setPartySuggestions([]);
    };

    const onDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
        const currentDate = selectedDate || (editableData ? new Date(editableData.date) : new Date());
        setShowDatePicker(Platform.OS === 'ios');
        if (event.type === "set" && editableData) {
            // Format date to YYYY-MM-DD
            const formattedDate = currentDate.toLocaleDateString('en-CA');
            setEditableData({ ...editableData, date: formattedDate });
        }
    };

    const formatDateForDisplay = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    };

    const handleDelete = () => {
        showAlert({
          type: 'error',
          title: 'Confirm Deletion',
          message: 'Are you sure you want to delete this transaction? This action cannot be undone.',
          primaryLabel: 'Delete',
          onPrimaryPress: () => {
            if (!invoiceId) return;
            deleteReport(invoiceId)
              .then(() => {
                navigation.goBack();
              })
              .catch((error: any) => {
                console.error("Error deleting transaction:", error);
                showAlert({
                  type: 'error',
                  title: 'Deletion Failed',
                  message: 'An error occurred while deleting the transaction. Please try again.',
                });
              });
          },
          secondaryLabel: 'Cancel',
        });
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" />
            </View>
        )
    }

    if (error) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
                <Text style={{ color: 'red', textAlign: 'center' }}>{error}</Text>
            </View>
        );
    }

    if (!saleData || !editableData) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text>No sale data found for this transaction.</Text>
            </View>
        )
    }
    
    return (
        <SafeAreaView style={styles.container}>
            <StatusBar backgroundColor="#fff" barStyle="dark-content" />
            <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
                {/* Header */}
                <ScreenHeader 
                    title="Sale"
                    onBack={() => navigation.goBack()}
                    onShare={() => setShowShareModal(true)}
                    onMore={() => setShowMoreModal(true)}
                />

                {/* Invoice & Date */}
                <View style={styles.row}>
                    <View style={styles.colLeft}>
                        <DetailInfoRow 
                            label="Invoice No." 
                            value={editableData.invoiceNo}
                            isEditing={isEditing}
                            onChangeText={(text) => setEditableData({ ...editableData, invoiceNo: text })}
                        />
                    </View>
                    <View style={styles.colRight}>
                        <DetailInfoRow 
                            label="Date" 
                            value={formatDateForDisplay(editableData.date)} 
                            isTouchable={true}
                            isEditing={isEditing}
                            onTouch={() => isEditing && setShowDatePicker(true)}>
                            <MaterialIcons name="keyboard-arrow-down" size={18} color="#374151" />
                        </DetailInfoRow>
                    </View>
                </View>

                {/* Customer Name & Party Balance */}
                <View style={styles.row}>
                    <View style={{ flex: 1 }}>
                        <DetailInfoRow
                            label="Customer Name *"
                            value={editableData.customerName}
                            isEditing={isEditing}
                            onChangeText={(text) => {
                                setEditableData({ ...editableData, customerName: text });
                                if (text.trim().length >= 1) {
                                    setShowPartySuggestions(true);
                                } else {
                                    setShowPartySuggestions(false);
                                }
                            }}
                        />
                        {isLoadingParties && isEditing && (
                            <View style={styles.partyLoadingIndicator}>
                                <ActivityIndicator size="small" color="#c6040a" />
                            </View>
                        )}
                        {showPartySuggestions && isEditing && partySuggestions.length > 0 && (
                            <View style={styles.partySuggestionsContainer}>
                                <ScrollView
                                    style={styles.partySuggestionsScrollView}
                                    keyboardShouldPersistTaps="handled"
                                    nestedScrollEnabled
                                >
                                    <TouchableOpacity
                                        style={styles.addPartyButton}
                                        onPress={() => {
                                            setShowPartySuggestions(false);
                                            navigation.navigate('PartyFrom' as any, { partyName: editableData.customerName });
                                        }}
                                    >
                                        <Ionicons name="add-circle-outline" size={20} color="#c6040a" />
                                        <Text style={styles.addPartyText}>Add New Party</Text>
                                    </TouchableOpacity>
                                    {partySuggestions.map((party, index) => (
                                        <TouchableOpacity
                                            key={`${party.type}-${party.id || index}`}
                                            style={styles.partySuggestionItem}
                                            onPress={() => handlePartySelect(party)}
                                        >
                                            <View>
                                                <Text style={styles.partySuggestionName}>{party.name}</Text>
                                                {party.phone && <Text style={styles.partySuggestionPhone}>{party.phone}</Text>}
                                            </View>
                                            {party.balance != null && <Text style={styles.partySuggestionBalance}>₹{Number(party.balance).toFixed(2)}</Text>}
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>
                        )}
                    </View>
                    <View style={{ flex: 1, alignItems: 'flex-end' }}>
                        <Text style={styles.partyBalance}>Party Balance: <Text style={{ color: editableData.customerBalance < 0 ? '#DC2626' : '#c6040a' }}>₹ {editableData.customerBalance.toFixed(2)}</Text></Text>
                    </View>
                </View>

                {/* Phone Number */}
                <View style={styles.row}><DetailInfoRow 
                    label="Phone Number" 
                    value={editableData.customerPhoneNumber}
                    isEditing={isEditing}
                    onChangeText={(text) => setEditableData({ ...editableData, customerPhoneNumber: text })}
                /></View>

                {/* Amounts Section (matches screenshot) */}
                <AmountDetails 
                    data={editableData} 
                    received={received} 
                    onReceivedChange={(isChecked) => {
                        setReceived(isChecked);
                        if (editableData) {
                            // Logic: If Checked -> Auto-fill with Total Amount. If Unchecked -> Set to 0.
                            const newReceivedAmount = isChecked ? editableData.totalAmount : 0;
                            const newDueBalance = editableData.totalAmount - newReceivedAmount;

                            setEditableData({
                                ...editableData,
                                receivedAmount: newReceivedAmount,
                                dueBalance: newDueBalance
                            });
                        }
                    }}
                    isEditing={isEditing}
                    onReceivedAmountChange={(text: string) => {
                        if (!editableData) return;
            
                        // Sanitize input: allow only numbers and a single decimal point
                        let sanitizedText = text.replace(/[^0-9.]/g, '');
                        const parts = sanitizedText.split('.');
                        if (parts.length > 2) {
                            sanitizedText = parts[0] + '.' + parts.slice(1).join('');
                        }
            
                        // Use the sanitized text for display, but parse it for calculation
                        const amountValue = parseFloat(sanitizedText);
                        const newDueBalance = editableData.totalAmount - (isNaN(amountValue) ? 0 : amountValue);
            
                        setEditableData({
                            ...editableData,
                            receivedAmount: sanitizedText as any,
                            dueBalance: newDueBalance,
                        });
                    }}
                />


                {/* Payment Type */}
                <View style={styles.row}>
                    <Text style={styles.label}>Payment Type</Text>
                    <TouchableOpacity 
                        style={styles.paymentTypeBtn}
                        onPress={() => isEditing && setShowPaymentTypeModal(true)}
                        disabled={!isEditing}
                    >
                        <Text style={styles.paymentTypeText}>{editableData.paymentType}</Text>
                        <MaterialIcons name="keyboard-arrow-down" size={18} color="#059669" />
                    </TouchableOpacity>
                </View>
                {!isEditing && (
                    <TouchableOpacity style={styles.addPaymentTypeBtn}>
                        <Text style={styles.addPaymentTypeText}>+ Add Payment Type</Text>
                    </TouchableOpacity>)}

                {/* State of Supply */}
                <View style={styles.row}>
                    <Text style={styles.label}>State of Supply</Text>
                    <TouchableOpacity 
                        style={styles.stateSelectBtn} 
                        onPress={() => isEditing && setShowStateModal(true)}
                        disabled={!isEditing}
                    >
                        <Text style={styles.stateSelectText}>{editableData.supplyState || 'Select State'}</Text>
                        <MaterialIcons name="keyboard-arrow-down" size={18} color="#374151" />
                    </TouchableOpacity>
                </View>

                {/* Description & Add Note */}
                <View style={styles.row}>
                    <Text style={styles.label}>Description</Text>
                </View>
                <View style={styles.noteBox}>
                    <TextInput
                        style={styles.noteInput}
                        placeholder="Add Note"
                        value={editableData.description}
                        onChangeText={(text) => setEditableData({ ...editableData, description: text })}
                        editable={isEditing}
                    />
                    <TouchableOpacity style={styles.addDocBtn}>
                        <MaterialIcons name="attach-file" size={22} color="#2563EB" />
                    </TouchableOpacity>
                </View>
                <TouchableOpacity style={styles.addDocumentBtn}>
                    <Feather name="file" size={20} color="#9CA3AF" />
                    <Text style={styles.addDocumentText}>Add Document</Text>
                </TouchableOpacity>
                <Text style={styles.uploadNote}>Internal is required to upload</Text>

            </ScrollView>
            {/* Footer Buttons */}
            {isEditing ? (
                <View style={styles.footer}>
                    <TouchableOpacity style={[styles.footerBtn, styles.deleteBtn]} onPress={handleCancelEdit}>
                        <Text style={styles.deleteText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.footerBtn, styles.editBtn]} onPress={handleUpdate} disabled={isSaving}>
                        {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.editText}>Save</Text>}
                    </TouchableOpacity>
                </View>
            ) : (
                <View style={styles.footer}>
                    <TouchableOpacity style={[styles.footerBtn, styles.deleteBtn]} onPress={handleDelete}><Text style={styles.deleteText}>Delete</Text></TouchableOpacity>
                    <TouchableOpacity style={[styles.footerBtn, styles.editBtn]} onPress={() => setIsEditing(true)}><Text style={styles.editText}>Edit</Text></TouchableOpacity>
                </View>
            )}

            {/* State Selection Modal */}
            <StateSelectionModal visible={showStateModal} onClose={() => setShowStateModal(false)} onSelectState={handleStateSelect} />

            {/* Payment Type Selection Modal */}
            <PaymentTypeSelectionModal visible={showPaymentTypeModal} onClose={() => setShowPaymentTypeModal(false)} onSelectPaymentType={handlePaymentTypeSelect} />

            {/* Date Picker */}
            {showDatePicker && (
                <DateTimePicker
                    value={editableData ? new Date(editableData.date) : new Date()}
                    mode="date"
                    display="default"
                    onChange={onDateChange}
                />
            )}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#fff',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2
    },
    headerBtn: { paddingVertical: 8, marginTop: 30 },
    headerTitle: { flex: 1, fontSize: 18, fontWeight: '600', color: '#000' , marginTop: 30, paddingLeft: 8},
    headerActions: { flexDirection: 'row', gap: 8 },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: '5%',
        marginTop: 16,
        width: '90%',
        flexWrap: 'wrap',
    },
    colLeft: { flex: 1, marginRight: 8 },
    colRight: { flex: 1, marginLeft: 8 },
    label: { fontSize: 13, color: '#6B7280', fontWeight: '500', marginBottom: 4 },
    inputBox: {
        backgroundColor: '#F3F4F6',
        borderRadius: 6,
        padding: 10,
        minWidth: 80,
        width: '100%',
        color: '#374151',
    },
    inputBoxRow: {
        backgroundColor: '#F3F4F6',
        borderRadius: 6,
        padding: 10,
        flexDirection: 'row',
        alignItems: 'center',
        minWidth: 80,
        width: '100%',
        justifyContent: 'space-between',
    },
    partyBalance: { fontSize: 13, color: '#DC2626', fontWeight: '500' },
    partyLoadingIndicator: { position: 'absolute', right: 12, top: 32 },
    amountBox: {
        backgroundColor: '#E0ECF7',
        borderRadius: 8,
        marginHorizontal: '5%',
        marginTop: 16,
        padding: 16,
        width: '90%',
    },
    amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    amountLabel: { fontSize: 13, color: '#374151', fontWeight: '500' },
    amountInput: {
        borderBottomWidth: 1,
        borderColor: '#2563EB',
        paddingVertical: 0,
        paddingHorizontal: 4,
        textAlign: 'right',
    },
    amountValue: { fontSize: 15, fontWeight: '700', color: '#374151' },
    checkboxContainer: { marginRight: 8 },
    checkbox: {
        width: 18,
        height: 18,
        borderRadius: 4,
        borderWidth: 2,
        borderColor: '#2563EB',
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkboxChecked: {
        backgroundColor: '#2563EB',
        borderColor: '#2563EB',
    },
    checkboxTick: {
        width: 10,
        height: 10,
        backgroundColor: '#fff',
        borderRadius: 2,
    },
    paymentTypeBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 6,
        padding: 10,
        marginLeft: 8,
        flex: 1,
        minWidth: 80,
    },
    paymentTypeText: { color: '#059669', fontWeight: '600', fontSize: 14, marginRight: 4 },
    addPaymentTypeBtn: { marginHorizontal: '5%', marginTop: 8, width: '90%' },
    addPaymentTypeText: { color: '#2563EB', fontWeight: '500', fontSize: 14 },
    stateSelectBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 6,
        padding: 10,
        marginLeft: 8,
        flex: 1,
        minWidth: 80,
    },
    stateSelectText: { color: '#374151', fontWeight: '500', fontSize: 14, marginRight: 4 },
    noteBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 6,
        marginHorizontal: '5%',
        marginTop: 8,
        padding: 10,
        width: '90%',
    },
    noteInput: { flex: 1, fontSize: 14, color: '#374151' },
    addDocBtn: { marginLeft: 8 },
    addDocumentBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 6,
        marginHorizontal: '5%',
        marginTop: 8,
        padding: 10,
        width: '90%',
    },
    addDocumentText: { color: '#9CA3AF', fontWeight: '500', fontSize: 14, marginLeft: 8 },
    uploadNote: { fontSize: 11, color: '#9CA3AF', marginHorizontal: '5%', marginTop: 4, width: '90%' },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
        paddingHorizontal: '5%',
        paddingBottom: '8%',
        paddingTop: 16,
        borderTopWidth: 1, 
        borderTopColor: '#F3F4F6'
    },
    footerBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    deleteBtn: {
        backgroundColor: '#F3F4F6',
        marginRight: 8,
    },
    deleteText: { color: '#DC2626', fontWeight: '600', fontSize: 15, textAlign: 'center' },
    editBtn: {
        backgroundColor: '#2563EB',
        marginLeft: 8,
    },
    // Party suggestions styles
    partySuggestionsContainer: {
        marginTop: 4,
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        maxHeight: 200,
        zIndex: 1000,
        overflow: 'hidden',
        position: 'absolute',
        top: 60,
        left: 0,
        right: 0,
        elevation: 3,
    },
    partySuggestionsScrollView: {
        maxHeight: 200,
    },
    partySuggestionItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    partySuggestionName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 2,
    },
    partySuggestionPhone: {
        fontSize: 12,
        color: '#666',
    },
    partySuggestionBalance: {
        fontSize: 14,
        fontWeight: '600',
        color: '#c6040a',
        marginLeft: 8,
    },
    addPartyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
        backgroundColor: '#fff7f7',
    },
    addPartyText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#c6040a',
        marginLeft: 8,
    },
    editText: { color: '#fff', fontWeight: '600', fontSize: 15, textAlign: 'center' },
});

const modalStyles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    sheet: {
        backgroundColor: '#fff',
        borderRadius: 12,
        paddingVertical: 20,
        width: '90%',
        maxHeight: '80%',
        alignItems: 'center',
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 16,
    },
    item: {
        paddingVertical: 14,
        paddingHorizontal: 24,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        width: '100%',
    },
    itemText: {
        fontSize: 16,
    },
});

export default SaleTransactionDetail;