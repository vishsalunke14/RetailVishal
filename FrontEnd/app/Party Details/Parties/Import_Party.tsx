import React, { useState, useEffect } from "react";
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    TextInput,
    StatusBar,
    ActivityIndicator,
    FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import * as Contacts from 'expo-contacts';
import { bulkImportContacts, ContactImportDTO } from '@/services/contactImportService';
import { Header } from '../components/Header';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { useLoading } from '../hooks/useLoading';
import { useSearch } from '../hooks/useSearch';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

type Contact = {
    id: string;
    name: string;
    phoneNumbers?: Array<{ number?: string }>;
    emails?: Array<{ email?: string }>;
};

const ImportPartiesFromContacts = () => {
    const navigation = useNavigation();

    const [contacts, setContacts] = useState<Contact[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const { loading, withLoading } = useLoading(false);
    const [hasPermission, setHasPermission] = useState(false);
    const [selectedContacts, setSelectedContacts] = useState<Set<string>>(new Set());
    const { loading: importing, withLoading: withImporting } = useLoading(false);
    const { showAlert } = useAppAlert();

    // Request contacts permission
    const requestContactsPermission = async () => {
        try {
            const { status } = await Contacts.requestPermissionsAsync();
            if (status === 'granted') {
                setHasPermission(true);
                await loadContacts();
            } else {
                showAlert({
                    type: 'info',
                    title: 'Permission Required',
                    message: 'Please grant contacts permission to import parties from your contacts.',
                    primaryLabel: 'Open Settings',
                    onPrimaryPress: () => Contacts.requestPermissionsAsync(),
                    secondaryLabel: 'Cancel',
                });
            }
        } catch (error) {
            console.error('Error requesting permission:', error);
            showAlert({
                type: 'error',
                title: 'Error',
                message: 'Failed to request contacts permission',
            });
        }
    };

    // Load contacts from device
    const loadContacts = async () => {
        await withLoading(async () => {
            try {
                const { data } = await Contacts.getContactsAsync({
                    fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Emails],
                    sort: Contacts.SortTypes.FirstName,
                });

                if (data.length > 0) {
                    // Filter contacts that have phone numbers
                    const contactsWithPhone = data.filter(
                        contact => contact.phoneNumbers && contact.phoneNumbers.length > 0
                    );
                    setContacts(contactsWithPhone);
                }
            } catch (error) {
                console.error('Error loading contacts:', error);
                showAlert({
                    type: 'error',
                    title: 'Error',
                    message: 'Failed to load contacts',
                });
            }
        });
    };

    // Check permission on mount
    useEffect(() => {
        (async () => {
            const { status } = await Contacts.getPermissionsAsync();
            if (status === 'granted') {
                setHasPermission(true);
                await loadContacts();
            }
        })();
    }, []);

    // Filter contacts based on search query
    const searchFilteredContacts = React.useMemo(() => {
        if (!searchQuery.trim()) {
            return contacts;
        }
        const query = searchQuery.toLowerCase();
        return contacts.filter(contact => {
            const name = contact.name?.toLowerCase() || '';
            const phone = contact.phoneNumbers?.[0]?.number?.replace(/\D/g, '') || '';
            return name.includes(query) || phone.includes(query);
        });
    }, [searchQuery, contacts]);

    // Toggle contact selection
    const toggleContactSelection = (contactId: string) => {
        const newSelected = new Set(selectedContacts);
        if (newSelected.has(contactId)) {
            newSelected.delete(contactId);
        } else {
            newSelected.add(contactId);
        }
        setSelectedContacts(newSelected);
    };

    // Format phone number (remove special characters)
    const formatPhoneNumber = (phoneNumber?: string) => {
        if (!phoneNumber) return '';
        // Remove all non-digit characters
        const digits = phoneNumber.replace(/\D/g, '');
        // Take last 10 digits if longer than 10
        return digits.length > 10 ? digits.slice(-10) : digits;
    };

    // Import selected contacts
    const handleImportContacts = async () => {
        if (selectedContacts.size === 0) {
            showAlert({
                type: 'info',
                title: 'No Selection',
                message: 'Please select at least one contact to import',
            });
            return;
        }

        await withImporting(async () => {
            try {
                const contactsToImport: ContactImportDTO[] = contacts
                    .filter(c => selectedContacts.has(c.id))
                    .map(contact => ({
                        name: contact.name || 'Unknown',
                        phone: formatPhoneNumber(contact.phoneNumbers?.[0]?.number),
                        email: contact.emails?.[0]?.email || '',
                        address: '',
                        gstin: '',
                        state: '',
                        gstType: 'Unregistered/Consumer',
                    }))
                    .filter(c => c.phone.length === 10); // Only import valid 10-digit numbers

                if (contactsToImport.length === 0) {
                    showAlert({
                        type: 'error',
                        title: 'Invalid Contacts',
                        message: 'No valid contacts selected. Phone numbers must be 10 digits.',
                    });
                    return;
                }

                // Call API to import contacts using service
                const result = await bulkImportContacts(contactsToImport);

                showAlert({
                    type: 'success',
                    title: 'Import Successful',
                    message: `Successfully imported ${result.successfulImports} of ${result.totalContacts} contacts.` +
                        (result.failedImports > 0 ? `\n${result.failedImports} failed.` : ''),
                    primaryLabel: 'OK',
                    onPrimaryPress: () => navigation.goBack(),
                });
            } catch (error: any) {
                console.error('Error importing contacts:', error);
                const errorMessage = error.response?.data?.message || error.message || 'Failed to import contacts';
                showAlert({
                    type: 'error',
                    title: 'Import Failed',
                    message: errorMessage,
                });
            }
        });
    };

    // Render contact item
    const renderContact = ({ item }: { item: Contact }) => {
        const isSelected = selectedContacts.has(item.id);
        const phoneNumber = item.phoneNumbers?.[0]?.number || 'No phone';
        const email = item.emails?.[0]?.email || '';

        return (
            <TouchableOpacity
                style={[styles.contactCard, isSelected && styles.contactCardSelected]}
                onPress={() => toggleContactSelection(item.id)}
                activeOpacity={0.7}
            >
                <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                    {isSelected && <Ionicons name="checkmark" size={16} color="#fff" />}
                </View>
                <View style={styles.contactInfo}>
                    <Text style={styles.contactName}>{item.name}</Text>
                    <Text style={styles.contactPhone}>{phoneNumber}</Text>
                    {email && <Text style={styles.contactEmail}>{email}</Text>}
                </View>
            </TouchableOpacity>
        );
    };

    // Permission request screen
    if (!hasPermission) {
        return (
            <SafeAreaView style={styles.container} edges={["top", "left", "right", "bottom"]}>
                <StatusBar backgroundColor="#fff" barStyle="dark-content" />
                <Header title="Import Parties from Contacts" />
                <View style={styles.separator} />
                <View style={styles.permissionContainer}>
                    <Ionicons name="people-outline" size={80} color="#c6040a" />
                    <Text style={styles.permissionTitle}>Contacts Permission Required</Text>
                    <Text style={styles.permissionText}>
                        To import parties from your contacts, we need access to your device contacts.
                    </Text>
                    <TouchableOpacity
                        style={styles.permissionButton}
                        onPress={requestContactsPermission}
                    >
                        <Text style={styles.permissionButtonText}>Grant Permission</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={["top", "left", "right","bottom"]}>
            <StatusBar backgroundColor="#fff" barStyle="dark-content" />
            <Header title="Import Parties from Contacts" />
            <View style={styles.separator} />

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <Ionicons name="search-outline" size={20} color="#9aa0a6" />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search Contact"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholderTextColor="#9aa0a6"
                />
                {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={20} color="#9aa0a6" />
                    </TouchableOpacity>
                )}
            </View>

            {/* Loading */}
            {loading && <LoadingState message="Loading contacts..." />}

            {/* Contacts List */}
            {!loading && (
                <>
                    {/* Selection Info */}
                    {selectedContacts.size > 0 && (
                        <View style={styles.selectionInfo}>
                            <Text style={styles.selectionText}>
                                {selectedContacts.size} contact{selectedContacts.size > 1 ? 's' : ''} selected
                            </Text>
                            <TouchableOpacity onPress={() => setSelectedContacts(new Set())}>
                                <Text style={styles.clearSelection}>Clear</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    <FlatList
                        data={searchFilteredContacts}
                        renderItem={renderContact}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={[
                            styles.contactsList,
                            selectedContacts.size > 0 && styles.contactsListWithButton
                        ]}
                        ListEmptyComponent={
                            <EmptyState
                                icon="people-outline"
                                title={searchQuery ? 'No contacts found' : 'No contacts available'}
                            />
                        }
                    />
                </>
            )}

            {/* Import Button */}
            {selectedContacts.size > 0 && (
                <SafeAreaView style={styles.importButtonContainer} edges={['bottom']}>
                    <TouchableOpacity
                        style={styles.importButton}
                        onPress={handleImportContacts}
                        disabled={importing}
                    >
                        {importing ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <Text style={styles.importButtonText}>
                                Import {selectedContacts.size} Contact{selectedContacts.size > 1 ? 's' : ''}
                            </Text>
                        )}
                    </TouchableOpacity>
                </SafeAreaView>
            )}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F5F5F5",
    },
    separator: {
        height: 1,
        backgroundColor: "#f0f0f0",
    },
    searchContainer: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#fff",
        margin: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#e0e0e0",
    },
    searchInput: {
        flex: 1,
        marginLeft: 8,
        fontSize: 14,
        color: "#333",
    },
    permissionContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 32,
    },
    permissionTitle: {
        fontSize: 18,
        fontWeight: "600",
        color: "#333",
        marginTop: 24,
        marginBottom: 12,
        textAlign: "center",
    },
    permissionText: {
        fontSize: 14,
        color: "#666",
        textAlign: "center",
        marginBottom: 32,
        lineHeight: 20,
    },
    permissionButton: {
        backgroundColor: "#c6040a",
        paddingHorizontal: 32,
        paddingVertical: 14,
        borderRadius: 8,
    },
    permissionButtonText: {
        color: "#fff",
        fontSize: 14,
        fontWeight: "600",
    },
    selectionInfo: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: "#fff5f5",
        borderBottomWidth: 1,
        borderBottomColor: "#ffb3b3",
    },
    selectionText: {
        fontSize: 14,
        color: "#c6040a",
        fontWeight: "500",
    },
    clearSelection: {
        fontSize: 14,
        color: "#c6040a",
        fontWeight: "600",
    },
    contactsList: {
        paddingHorizontal: 16,
        paddingBottom: 16,
    },
    contactsListWithButton: {
        paddingBottom: 100,
    },
    contactCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#fff",
        padding: 16,
        borderRadius: 8,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: "#e0e0e0",
    },
    contactCardSelected: {
        borderColor: "#c6040a",
        backgroundColor: "#fff5f5",
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 4,
        borderWidth: 2,
        borderColor: "#c6040a",
        marginRight: 12,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#fff",
    },
    checkboxSelected: {
        backgroundColor: "#c6040a",
    },
    contactInfo: {
        flex: 1,
    },
    contactName: {
        fontSize: 14,
        fontWeight: "600",
        color: "#333",
        marginBottom: 4,
    },
    contactPhone: {
        fontSize: 12,
        color: "#666",
        marginBottom: 2,
    },
    contactEmail: {
        fontSize: 11,
        color: "#9aa0a6",
    },
    importButtonContainer: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        padding: 16,
        paddingBottom: 16,
        backgroundColor: "#fff",
        borderTopWidth: 1,
        borderTopColor: "#e0e0e0",
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: -2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 5,
    },
    importButton: {
        backgroundColor: "#c6040a",
        paddingVertical: 14,
        borderRadius: 8,
        alignItems: "center",
    },
    importButtonText: {
        color: "#fff",
        fontSize: 14,
        fontWeight: "600",
    },
});

export default ImportPartiesFromContacts;