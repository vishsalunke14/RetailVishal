import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { PageHeader } from '../Components/PageHeader';
import { DocumentNumberInput } from '../Components/DocumentNumberInput';
import { TransactionDatePicker } from '../Components/TransactionDatePicker';
import { PartyAutocomplete } from '../Components/PartyAutocomplete';
import { AmountInput } from '../Components/AmountInput';
import { useAmountSanitizer } from '../Hooks/useAmountSanitizer';
import { useDocumentNumber } from '../Hooks/useDocumentNumber';
import { createPayment } from "@/services/paymentService";
import { getUserData } from '@/utils/auth';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

const formatDisplayDate = (dateValue: Date = new Date()) => {
  const dd = dateValue.getDate().toString().padStart(2, '0');
  const mm = (dateValue.getMonth() + 1).toString().padStart(2, '0');
  const yyyy = dateValue.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const formatDateForApi = (displayDate: string) => {
  const [dd, mm, yyyy] = displayDate.split('/');
  return `${yyyy}-${mm}-${dd}`;
};

const PaymentIn: React.FC = () => {
  const params = useLocalSearchParams<{ 
    partyName?: string; 
    partyPhone?: string; 
    partyEmail?: string;
    supplierId?: string;
  }>();

  const [customerName, setCustomerName] = React.useState(params.partyName || '');
  const [phoneNumber, setPhoneNumber] = React.useState(params.partyPhone || '');
  const [receivedAmount, setReceivedAmount] = React.useState('');
  const [email, setEmail] = React.useState(params.partyEmail || '');
  const [showMoreOptions, setShowMoreOptions] = React.useState(false);
  const [selectedParty, setSelectedParty] = React.useState<{ type: 'customer' | 'supplier' } | null>(null);
  const [userId, setUserId] = React.useState<number | null>(null);
  const [date, setDate] = React.useState(() => formatDisplayDate());

  const { sanitizeInteger } = useAmountSanitizer();
  const documentNumber = useDocumentNumber({ initialNumber: '1' });

  React.useEffect(() => {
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
  }, []);

  const buildPayload = React.useCallback(() => ({
    receiptNo: documentNumber.getDisplayNumber(),
    paymentDate: formatDateForApi(date),
    partyName: customerName,
    partyPhoneNumber: phoneNumber,
    partyEmail: !selectedParty ? email : (selectedParty as any)?.email || '',
    amount: parseFloat(receivedAmount),
    partyType: selectedParty?.type || 'customer',
    totalAmount: 0.0,
  }), [date, customerName, phoneNumber, selectedParty, email, receivedAmount, documentNumber]);

  const apiPost = async () => {
    const paymentData = buildPayload();
    try {
      const res = await createPayment(paymentData, "IN");
      return res === 200;
    } catch (err) {
      return false;
    }
  };

  const handleSave = async () => {
    if (!selectedParty && customerName.trim().length > 0 && email.trim().length === 0) {
      showAlert({
        type: 'error',
        title: 'Validation Error',
        message: 'Email is required for new parties.',
      });
      return;
    }
    const result = await apiPost();
    if (result) {
      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Payment saved successfully',
        primaryLabel: 'OK',
        onPrimaryPress: () => router.back(),
      });
    } else {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Error saving payment',
      });
    }
    
  };

  const handleSaveAndNew = async () => {
    if (!selectedParty && customerName.trim().length > 0 && email.trim().length === 0) {
      showAlert({
        type: 'error',
        title: 'Validation Error',
        message: 'Email is required for new parties.',
      });
      return;
    }
    const result = await apiPost();
    if (result) {
      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Payment saved successfully',
      });
      documentNumber.setDocumentNo((parseInt(documentNumber.documentNo) + 1).toString());
      setCustomerName('');
      setPhoneNumber('');
      setReceivedAmount('');
      setEmail('');
      setSelectedParty(null);
    } else {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Error saving payment',
      });
    }
  };

  const handlePartySelect = (party: any) => {
    setCustomerName(party.name || '');
    if (party.phone) setPhoneNumber(party.phone);
    setEmail(party.email || '');
    setSelectedParty(party);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <PageHeader title="Payment-In" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.section}>
          <View style={styles.row2}>
            <View style={styles.col}>
              <DocumentNumberInput
                value={documentNumber.documentNo}
                onChange={documentNumber.setDocumentNo}
                documentType="receipt"
              />
            </View>
            <View style={styles.col}>
              <TransactionDatePicker value={date} onChange={setDate} label="Date" />
            </View>
          </View>
        </View>

        <View style={styles.separator} />

        <View style={styles.fieldGroup}>
          <PartyAutocomplete
            value={customerName}
            onChange={setCustomerName}
            onSelectParty={handlePartySelect}
            partyType="both"
            userId={userId}
            label="Customer Name"
            placeholder="Enter customer name"
            showBalance={false}
            required={!customerName}
          />
        </View>

        {selectedParty === null && customerName.trim().length > 0 && (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Email</Text>
            <View style={[styles.fieldInputWrapper, styles.fieldInputRequired]}>
              <TextInput
                style={styles.fieldInput}
                value={email}
                onChangeText={setEmail}
                placeholder="Enter party email *"
                placeholderTextColor="#999"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>
        )}

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Phone Number</Text>
          <View style={styles.fieldInputWrapper}>
            <TextInput
              style={styles.fieldInput}
              value={phoneNumber}
              onChangeText={(t) => setPhoneNumber(sanitizeInteger(t))}
              keyboardType="phone-pad"
              placeholder="Phone Number"
              placeholderTextColor="#999"
            />
          </View>
        </View>

        <View style={styles.receivedSection}>
          <View style={styles.receivedContainer}>
            <Text style={styles.receivedLabel}>Received</Text>
            <View style={styles.amountContainer}>
              <Text style={styles.currencySymbol}>₹</Text>
              <View style={styles.amountInputContainer}>
                <AmountInput
                  value={receivedAmount}
                  onChange={setReceivedAmount}
                  placeholder="0"
                  allowDecimals
                />
                <View style={styles.dashedUnderline}/>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      <SafeAreaView style={styles.footer} edges={["bottom"]}>
        <TouchableOpacity style={styles.saveNewButton} onPress={handleSaveAndNew}>
          <Text style={styles.saveNewText}>Save & New</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveText}>Save</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.shareFloatingButton} onPress={() => setShowMoreOptions(true)}>
          <Ionicons name="share" size={20} color="#fff"/>
        </TouchableOpacity>
      </SafeAreaView>

      {showMoreOptions && (
        <View style={styles.modalOverlay}>
          <View style={styles.moreOptionsSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>More Options</Text>
              <TouchableOpacity onPress={() => setShowMoreOptions(false)}>
                <Ionicons name="close" size={22} color="#333"/>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.optionRow}><Text style={styles.optionText}>Share</Text></TouchableOpacity>
            <TouchableOpacity style={styles.optionRow}><Text style={styles.optionText}>Print</Text></TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  separator: { height: 1, backgroundColor: '#e3f2fd' },
  content: { flex: 1 },
  section: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 16 },
  row2: { flexDirection: 'row', justifyContent: 'space-between' },
  col: { flex: 1, marginHorizontal: 8 },
  fieldGroup: { marginHorizontal: 16, marginTop: 12 },
  fieldLabel: { fontSize: 12, color: '#9aa0a6', marginBottom: 6 },
  fieldInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  fieldInputRequired: { borderWidth: 2, borderColor: '#c6040a' },
  fieldInput: { flex: 1, fontSize: 14, color: '#333' },
  receivedSection: { backgroundColor: '#e3f2fd', paddingHorizontal: 16, paddingVertical: 16, marginTop: 12 },
  receivedContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  receivedLabel: { fontSize: 16, fontWeight: '500', color: '#333' },
  amountContainer: { flexDirection: 'row', alignItems: 'center' },
  currencySymbol: { fontSize: 18, fontWeight: '600', color: '#333', marginRight: 4 },
  amountInputContainer: { position: 'relative', minWidth: 120 },
  dashedUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    borderStyle: 'dashed',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  saveNewButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flex: 1,
    marginRight: 8,
    alignItems: 'center',
  },
  saveNewText: { fontSize: 16, fontWeight: '500', color: '#333' },
  saveButton: {
    backgroundColor: '#c6040a',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flex: 1,
    marginRight: 8,
    alignItems: 'center',
  },
  saveText: { fontSize: 16, fontWeight: '500', color: '#fff' },
  shareFloatingButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#c6040a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  moreOptionsSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sheetTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  optionRow: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  optionText: { fontSize: 14, color: '#333' },
});

export default PaymentIn;