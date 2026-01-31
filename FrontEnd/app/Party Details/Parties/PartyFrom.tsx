import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import GSTDetailsSection from './Gstdetails';
import Constants from 'expo-constants';
import { createSupplier, type SupplierPayload } from '@/services/customerSupplierService';
import { Header } from '../components/Header';
import { formatDate } from '../utils/formatters';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

type FlowType = 'receive' | 'pay';

export default function PartyFrom() {
    const params = useLocalSearchParams();
    const rawPartyName = (params as any)?.partyName as string | string[] | undefined;
    const initialPartyName = Array.isArray(rawPartyName)
        ? (rawPartyName[0] ?? '')
        : (typeof rawPartyName === 'string' ? rawPartyName : '');

    const [partyName, setPartyName] = useState(initialPartyName);
    const [contactNumber, setContactNumber] = useState('');
    const [openingBalance, setOpeningBalance] = useState('');
    const [asOfDate, setAsOfDate] = useState(getTodayDate());
    const [flow, setFlow] = useState<FlowType>('pay');
    const [activeTab, setActiveTab] = useState<'addresses' | 'gst'>('addresses');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');
    const [gstin, setGstin] = useState('');
    const [stateName, setStateName] = useState<string>('State');
    const [gstType, setGstType] = useState<string>('Unregistered/Consumer');

    // Format today's date
    function getTodayDate() {
        return formatDate(new Date());
    }

    const handleContactNumberChange = (text: string) => {
        const formattedText = text.replace(/[^0-9]/g, '').slice(0, 10);
        setContactNumber(formattedText);
    };

    const canSave = useMemo(() => partyName.trim().length > 0, [partyName]);
    const { showAlert } = useAppAlert();

    // Navigate to import contacts page
    const handleImportFromContacts = () => {
        router.push('/Party Details/Parties/Import_Party' as any);
    };

    const handleSaveParty = async () => {
        if (!partyName.trim()) {
            showAlert({
                type: 'error',
                title: 'Validation',
                message: 'Party name is required',
            });
            return;
        }
        if (!contactNumber.trim()) {
            showAlert({
                type: 'error',
                title: 'Validation',
                message: 'Phone number is required',
            });
            return;
        }
        if (!email.trim()) {
            showAlert({
                type: 'error',
                title: 'Validation',
                message: 'Email is required',
            });
            return;
        }
        if ((gstType === 'Registered-Regular' || gstType === 'Registered-Composite') && !gstin.trim()) {
            showAlert({
                type: 'error',
                title: 'Validation',
                message: 'GSTIN is required for Registered taxpayers',
            });
            return;
        }

        try {
            const userId = (Constants.expoConfig?.extra as any)?.userId ?? 1;

            const payload: SupplierPayload = {
                user: { id: Number(userId) },
                name: partyName.trim(),
                phone: contactNumber.trim(),
                email: email.trim(),
                address: address.trim() || undefined,
                gstin: gstin.trim() || undefined,
                state: stateName && stateName !== 'State' ? stateName.trim() : undefined,
                paymentStatus: flow,
                openingBalance: (() => {
                    const val = parseFloat(openingBalance);
                    return Number.isFinite(val) ? val : undefined;
                })(),
                gstType,
            };

            await createSupplier(payload);
            showAlert({
                type: 'success',
                title: 'Success',
                message: 'Supplier saved successfully',
                primaryLabel: 'OK',
                onPrimaryPress: () => router.back(),
            });

            // Clear fields after save
            setPartyName('');
            setContactNumber('');
            setOpeningBalance('');
            setAsOfDate(getTodayDate());
            setEmail('');
            setAddress('');
            setGstin('');
            setStateName('State');
            setGstType('Unregistered/Consumer');

            router.replace('/User-pages/HomePage');
        } catch (error: any) {
            const msg = error?.response?.data?.message || error?.message || 'Failed to save supplier';
            console.error('Error saving supplier:', error);
            showAlert({
                type: 'error',
                title: 'Error',
                message: msg,
            });
        }
    };

    return (
        <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
            <Header title="Add New Party" />
            <View style={{ height: 1, backgroundColor: '#e3f2fd' }} />

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                    {/* Card */}
                    <View style={styles.card}>
                        {/* Party Name */}
                        <Text style={styles.label}>Party Name *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g. ABC Company"
                            value={partyName}
                            onChangeText={setPartyName}
                        />

                        {/* Add party through contacts - VISIBLE */}
                        <TouchableOpacity
                            onPress={handleImportFromContacts}
                            style={styles.linkContainer}
                            activeOpacity={0.7}
                        >
                            <Ionicons name="people-outline" size={16} color="#c6040a" />
                            <Text style={styles.link}>Add party through contacts</Text>
                        </TouchableOpacity>

                        {/* Contact Number */}
                        <View style={{ height: 16 }} />
                        <TextInput
                            style={styles.input}
                            placeholder="Contact Number"
                            value={contactNumber}
                            onChangeText={handleContactNumberChange}
                            maxLength={10}
                            keyboardType="number-pad"
                        />

                        {/* Opening Balance + As of Date */}
                        <View style={styles.row}>
                            <View style={[styles.col, { marginRight: 10 }]}>
                                <Text style={styles.smallLabel}>Opening Bal.</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="0.00"
                                    keyboardType="decimal-pad"
                                    value={openingBalance}
                                    onChangeText={setOpeningBalance}
                                />
                            </View>
                            <View style={[styles.col, { marginLeft: 10 }]}>
                                <Text style={styles.smallLabel}>As of Date</Text>
                                <View style={styles.inputWithIcon}>
                                    <TextInput
                                        style={[styles.input, { paddingRight: 38 }]}
                                        placeholder="DD/MM/YYYY"
                                        value={asOfDate}
                                        onChangeText={setAsOfDate}
                                    />
                                    <Ionicons
                                        name="calendar-clear-outline"
                                        size={18}
                                        color="#4a90a4"
                                        style={styles.inputRightIcon}
                                    />
                                </View>
                            </View>
                        </View>

                        {/* Flow */}
                        <View style={styles.radioRow}>
                            <TouchableOpacity style={styles.radioItem} onPress={() => setFlow('receive')}>
                                <Ionicons
                                    name={flow === 'receive' ? 'radio-button-on' : 'radio-button-off'}
                                    size={18}
                                    color={flow === 'receive' ? '#c6040a' : '#666'}
                                />
                                <Text
                                    style={[
                                        styles.radioText,
                                        flow === 'receive' ? styles.radioTextActive : styles.radioTextDim,
                                    ]}
                                >
                                    To Receive
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.radioItem} onPress={() => setFlow('pay')}>
                                <Ionicons
                                    name={flow === 'pay' ? 'radio-button-on' : 'radio-button-off'}
                                    size={18}
                                    color={flow === 'pay' ? '#c6040a' : '#666'}
                                />
                                <Text
                                    style={[
                                        styles.radioText,
                                        flow === 'pay' ? styles.radioTextActive : styles.radioTextDim,
                                    ]}
                                >
                                    To Pay
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Divider */}
                        <View style={styles.divider} />

                        {/* Credit Limit */}
                        <TouchableOpacity style={styles.creditRow}>
                            <Text style={styles.creditText}>Set Credit Limit</Text>
                            <Ionicons name="information-circle-outline" size={16} color="#7d8ba1" />
                        </TouchableOpacity>
                    </View>

                    {/* Segments */}
                    <View style={styles.segments}>
                        <TouchableOpacity
                            style={[styles.segment, activeTab === 'addresses' ? styles.segmentActive : styles.segmentInactive]}
                            onPress={() => setActiveTab('addresses')}
                        >
                            <Text style={[styles.segmentText, activeTab === 'addresses' && styles.segmentTextActive]}>
                                Addresses
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.segment, activeTab === 'gst' ? styles.segmentActive : styles.segmentInactive]}
                            onPress={() => setActiveTab('gst')}
                        >
                            <Text style={[styles.segmentText, activeTab === 'gst' && styles.segmentTextActive]}>
                                GST Details
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Tab content */}
                    {activeTab === 'addresses' ? (
                        <View style={styles.card}>
                            <TextInput
                                style={styles.input}
                                placeholder="Billing Address"
                                value={address}
                                onChangeText={setAddress}
                            />
                            <View style={{ height: 12 }} />
                            <TextInput
                                style={styles.input}
                                placeholder="Email Address"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                value={email}
                                onChangeText={setEmail}
                            />
                        </View>
                    ) : (
                        <GSTDetailsSection
                            stateName={stateName}
                            setStateName={setStateName}
                            gstType={gstType}
                            setGstType={setGstType}
                            gstin={gstin}
                            setGstin={setGstin}
                        />
                    )}

                    {/* Info box */}
                    <View style={styles.infoBox}>
                        <Text style={styles.infoText}>
                            Parties are people you do business with. Use them for invoices and to keep track of your payables &
                            receivables.
                        </Text>
                    </View>

                    <View style={{ height: 110 }} />
                </ScrollView>

                {/* Save bar */}
                <SafeAreaView style={styles.saveBarWrap} edges={["bottom"]}>
                    <TouchableOpacity
                        activeOpacity={canSave ? 0.8 : 1}
                        style={[styles.saveBar, !canSave && styles.saveBarDisabled]}
                        disabled={!canSave}
                        onPress={handleSaveParty}
                    >
                        <Text style={styles.saveBarText}>Save Party</Text>
                    </TouchableOpacity>
                </SafeAreaView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#F5F5F5'
    },
    scrollContent: {
        paddingBottom: 100
    },
    card: {
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginTop: 12,
        borderRadius: 8,
        padding: 16,
        borderWidth: 1,
        borderColor: '#e0e0e0'
    },
    label: {
        fontSize: 12,
        color: '#9aa0a6',
        marginBottom: 6
    },
    smallLabel: {
        fontSize: 12,
        color: '#9aa0a6',
        marginBottom: 6
    },
    input: {
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: '#fff',
        color: '#333',
        fontSize: 14
    },
    linkContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        paddingVertical: 4,
    },
    link: {
        color: '#c6040a',
        fontSize: 13,
        fontWeight: '600',
        marginLeft: 6,
    },
    row: {
        flexDirection: 'row',
        marginTop: 16
    },
    col: {
        flex: 1
    },
    inputWithIcon: {
        position: 'relative'
    },
    inputRightIcon: {
        position: 'absolute',
        right: 12,
        top: 14
    },
    radioRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 14
    },
    radioItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 24
    },
    radioText: {
        marginLeft: 8,
        fontSize: 14,
        color: '#333'
    },
    radioTextActive: {
        color: '#333',
        fontWeight: '600'
    },
    radioTextDim: {
        color: '#666'
    },
    divider: {
        height: 1,
        backgroundColor: '#e0e0e0',
        marginTop: 14
    },
    creditRow: {
        paddingTop: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center'
    },
    creditText: {
        color: '#c6040a',
        marginRight: 6,
        fontSize: 12,
        fontWeight: '500'
    },
    segments: {
        marginTop: 12,
        marginHorizontal: 16,
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        paddingTop: 8,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between'
    },
    segment: {
        paddingVertical: 10,
        paddingHorizontal: 16,
        flex: 1,
        alignItems: 'center'
    },
    segmentActive: {
        borderBottomWidth: 3,
        borderBottomColor: '#c6040a'
    },
    segmentInactive: {
        opacity: 0.4
    },
    segmentText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333'
    },
    segmentTextActive: {
        color: '#c6040a'
    },
    infoBox: {
        marginTop: 12,
        backgroundColor: '#e3f2fd',
        marginHorizontal: 16,
        padding: 12,
        borderRadius: 8
    },
    infoText: {
        fontSize: 12,
        color: '#333',
        textAlign: 'center'
    },
    saveBarWrap: {
        backgroundColor: '#fff',
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0'
    },
    saveBar: {
        backgroundColor: '#c6040a',
        borderRadius: 8,
        paddingVertical: 14,
        alignItems: 'center'
    },
    saveBarDisabled: {
        opacity: 0.5
    },
    saveBarText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600'
    },
});
