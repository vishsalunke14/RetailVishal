import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { PageHeader } from '../Components/PageHeader';
import { PartyAutocomplete } from '../Components/PartyAutocomplete';
import { DocumentNumberInput } from '../Components/DocumentNumberInput';
import { TransactionDatePicker } from '../Components/TransactionDatePicker';
import { AmountInput } from '../Components/AmountInput';
import { useAmountSanitizer } from '../Hooks/useAmountSanitizer';
import { useDocumentNumber } from '../Hooks/useDocumentNumber';
import { createPayment } from "@/services/paymentService";
import { getUserData } from '@/utils/auth';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

const PaymentOut: React.FC = () => {
  const { showAlert } = useAppAlert();
  const [userId, setUserId] = React.useState<number | null>(null);
  const [partyName, setPartyName] = React.useState('');
  const [phoneNumber, setPhoneNumber] = React.useState('');
  const [paidAmount, setPaidAmount] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [totalAmount, setTotalAmount] = React.useState('');
  const [selectedParty, setSelectedParty] = React.useState<{ type: 'customer' | 'supplier' } | null>(null);
  const [showMoreOptions, setShowMoreOptions] = React.useState(false);

  const { sanitizeInteger, sanitizeDecimal } = useAmountSanitizer();
  const [date, setDate] = React.useState(() => {
    const d = new Date();
    const dd = d.getDate().toString().padStart(2, '0');
    const mm = (d.getMonth() + 1).toString().padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  });
  const documentNumber = useDocumentNumber({ initialNumber: '1' });

  const formatDateForApi = () => {
    const [dd, mm, yyyy] = date.split('/');
    return `${yyyy}-${mm}-${dd}`;
  };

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

  const apiPost = async () => {
    const paymentData = {
      receiptNo: documentNumber.getDisplayNumber(),
      paymentDate: formatDateForApi(),
      partyName: partyName,
      partyPhoneNumber: phoneNumber,
      partyEmail: !selectedParty ? email : '',
      amount: parseFloat(paidAmount),
      partyType: selectedParty?.type || 'supplier',
      totalAmount: 0.00,
    };
    try {
      const res = await createPayment(paymentData, "OUT");
      return res === 200;
    } catch (err) {
      return false;
    }
  };

  const handleSave = async () => {
    if (!selectedParty && partyName.trim().length > 0 && email.trim().length === 0) {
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
    if (!selectedParty && partyName.trim().length > 0 && email.trim().length === 0) {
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
      setPartyName('');
      setPhoneNumber('');
      setPaidAmount('');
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
    setPartyName(party.name || '');
    if (party.phone) setPhoneNumber(party.phone);
    setEmail('');
    setSelectedParty(party);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <PageHeader title="Payment-Out" />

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
            value={partyName}
            onChange={setPartyName}
            onSelectParty={handlePartySelect}
            partyType="both"
            userId={userId}
            label="Party Name *"
            placeholder="Enter party name"
            showBalance={false}
            showTypeBadge={true}
            required={!partyName}
          />
        </View>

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

        {selectedParty === null && partyName.trim().length > 0 && (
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

        <View style={styles.amountSection}>
          <Text style={styles.amountLabel}>Paid</Text>
          <View style={styles.amountRight}>
            <Text style={styles.currency}>₹</Text>
            <View style={styles.amountInputContainer}>
              <AmountInput
                value={paidAmount}
                onChange={setPaidAmount}
                placeholder="0"
                allowDecimals={true}
              />
              <View style={styles.amountUnderline} />
            </View>
          </View>
        </View>

        <View style={styles.totalAmountSection}>
          <Text style={styles.totalAmountLabel}>Total Amount</Text>
          <View style={styles.amountRight}>
            <Text style={styles.currency}>₹</Text>
            <View style={styles.amountInputContainer}>
              <AmountInput
                value={totalAmount}
                onChange={setTotalAmount}
                placeholder="0"
                allowDecimals={true}
              />
              <View style={styles.amountUnderline} />
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Footer */}
      <SafeAreaView style={styles.footer} edges={["bottom"]}>
        <TouchableOpacity style={styles.saveNewButton} onPress={handleSaveAndNew}>
          <Text style={styles.saveNewText}>Save & New</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveText}>Save</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.shareFloatingButton} onPress={() => setShowMoreOptions(true)}>
          <Ionicons name="share" size={20} color="#fff" />
        </TouchableOpacity>
      </SafeAreaView>


      {/* More Options Sheet */}
      {showMoreOptions && (
        <View style={styles.modalOverlay}>
          <View style={styles.moreOptionsSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>More Options</Text>
              <TouchableOpacity onPress={() => setShowMoreOptions(false)}>
                <Ionicons name="close" size={22} color="#333" />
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff' },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  separator: { height: 1, backgroundColor: '#e3f2fd' },
  content: { flex: 1 },
  section: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 16 },
  row2: { flexDirection: 'row', justifyContent: 'space-between' },
  col: { flex: 1, marginHorizontal: 8 },
  label: { fontSize: 10, color: '#9aa0a6', marginBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff' },
  valueText: { flex: 1, fontSize: 12, color: '#333' },
  fieldGroup: { marginHorizontal: 16, marginTop: 12 },
  fieldLabel: { fontSize: 12, color: '#9aa0a6', marginBottom: 6 },
  fieldInputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', paddingHorizontal: 12, paddingVertical: 10 },
  fieldInputRequired: { borderWidth: 2, borderColor: '#c6040a' },
  fieldInput: { flex: 1, fontSize: 14, color: '#333' },
  amountSection: { marginTop: 12, backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  amountLabel: { fontSize: 14, color: '#333' },
  totalAmountSection: { marginTop: 12, backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalAmountLabel: { fontSize: 14, color: '#4caf50', fontWeight: '600' },
  amountRight: { flexDirection: 'row', alignItems: 'center' },
  currency: { fontWeight: '700', color: '#333' },
  amountInputContainer: { position: 'relative', marginLeft: 10, minWidth: 120 },
  amountInput: { fontWeight: '700', color: '#333', textAlign: 'right', paddingRight: 0 },
  amountUnderline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, borderBottomWidth: 1, borderBottomColor: '#333', borderStyle: 'dashed' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e0e0e0' },
  saveNewButton: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12, flex: 1, marginRight: 8, alignItems: 'center' },
  saveNewText: { fontSize: 16, fontWeight: '500', color: '#333' },
  saveButton: { backgroundColor: '#c6040a', borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12, flex: 1, marginRight: 8, alignItems: 'center' },
  saveText: { fontSize: 16, fontWeight: '500', color: '#fff' },
  shareFloatingButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#c6040a', justifyContent: 'center', alignItems: 'center' },
  modalOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  bottomSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 },
  moreOptionsSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sheetTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  sheetSubTitle: { fontSize: 12, color: '#666', marginTop: 8, marginBottom: 8 },
  prefixRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  prefixPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#e0e0e0', backgroundColor: '#fff' },
  prefixPillActiveNone: { backgroundColor: '#fff5f5', borderColor: '#ffb3b3' },
  prefixPillActiveAdd: { backgroundColor: '#FFF5F5', borderColor: '#ffb3b3' },
  prefixPillText: { fontSize: 12, color: '#666' },
  prefixPillTextActiveNone: { color: '#ff4d4d' },
  prefixPillTextActiveAdd: { color: '#c6040a' },
  sheetInputWrapper: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 16 },
  sheetInput: { fontSize: 14, color: '#333' },
  sheetSaveButton: { backgroundColor: '#c6040a', borderRadius: 8, alignItems: 'center', paddingVertical: 12 },
  sheetSaveText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  optionRow: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  optionText: { fontSize: 14, color: '#333' },
  centerModalOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, zIndex: 1100 },
  centerCard: { width: '100%', maxWidth: 480, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16 },
  centerTitle: { fontSize: 18, fontWeight: '600', color: '#111', marginBottom: 12 },
  centerLabel: { fontSize: 12, color: '#c6040a', marginBottom: 6 },
  centerInputWrapper: { borderWidth: 2, borderColor: '#c6040a', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 16 },
  centerInput: { fontSize: 16, color: '#333' },
  centerActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 24 },
  centerActionText: { color: '#c6040a', fontSize: 16, fontWeight: '600' },
    datePickerContainer: { position: 'absolute', top: '62%', left: 0, right: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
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
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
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
    partySuggestionContent: {
        flex: 1,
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
    partyTypeBadge: {
        width: 20,
        height: 20,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    partyTypeBadgeCustomer: {
        backgroundColor: '#e3f2fd',
    },
    partyTypeBadgeSupplier: {
        backgroundColor: '#fff3e0',
    },
    partyTypeText: {
        fontSize: 10,
        fontWeight: '700',
    },
    partyTypeTextCustomer: {
        color: '#1976d2',
    },
    partyTypeTextSupplier: {
        color: '#f57c00',
    },
});

export default PaymentOut;
