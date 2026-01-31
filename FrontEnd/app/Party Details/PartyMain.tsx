import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from 'expo-router';
import type { RootStackParamList } from '../_layout';
import { getSuppliers, getCustomers } from '@/services/customerSupplierService';
import { listInvoices } from '@/services/invoice';
import { LoadingState } from './components/LoadingState';
import { EmptyState } from './components/EmptyState';
import { useLoading } from './hooks/useLoading';
import { formatCurrency } from './utils/formatters';
import Ionicons from "@expo/vector-icons/Ionicons";
import ComingSoonModal from '../../components/App_Components/ComingSoonModal';


// Using vector icons (Ionicons) instead of image assets

interface PartyMainProps {
  onShowPartyDetailsShowAllModal?: () => void;
}

const Main: React.FC<PartyMainProps> = ({ onShowPartyDetailsShowAllModal }) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { loading, withLoading } = useLoading(true);
  const [error, setError] = React.useState<string | null>(null);
  const [suppliers, setSuppliers] = React.useState<Array<{ id: number; name: string; paymentStatus?: string; openingBalance?: number }>>([]);
  const [customers, setCustomers] = React.useState<Array<{ id: number; name: string; phone?: string }>>([]);
  const [customerBalances, setCustomerBalances] = React.useState<Record<number, number>>({});
  const [showComingSoonModal, setShowComingSoonModal] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;
    setError(null);

    const load = async () => {
      await withLoading(async () => {
        try {
          // Load suppliers, customers, and invoices in parallel
          const [supData, custData, invData] = await Promise.all([
            getSuppliers(),
            getCustomers(),
            listInvoices({ size: 1000 }),
          ]);

          if (!mounted) return;

        // Suppliers normalization
        const supList = Array.isArray(supData)
          ? supData.map((s: any) => ({
              id: s.id,
              name: s.name,
              paymentStatus: s.paymentStatus,
              openingBalance: typeof s.openingBalance === 'number' ? s.openingBalance : Number(s.openingBalance ?? 0),
            }))
          : [];
        setSuppliers(supList);

        // Customers normalization
        const custList = Array.isArray(custData)
          ? custData.map((c: any) => ({ id: c.id, name: c.name, phone: c.phone }))
          : [];
        setCustomers(custList);

        // Invoices: backend returns Page<InvoiceResponse> for list endpoint
        // Expect shape { content: [...], totalElements, ... } or array if not paged
        const invContent: any[] = Array.isArray(invData?.content)
          ? invData.content
          : Array.isArray(invData)
            ? invData
            : [];

        // Build balance map per customerId by summing remainingAmount
        const balanceMap: Record<number, number> = {};
        for (const inv of invContent) {
          const cid = inv.customerId as number | null;
          if (!cid) continue;
          const remaining = typeof inv.remainingAmount === 'number'
            ? inv.remainingAmount
            : Number(inv.remainingAmount ?? 0);
          if (!balanceMap[cid]) balanceMap[cid] = 0;
          balanceMap[cid] += remaining;
        }
          setCustomerBalances(balanceMap);
        } catch (e: any) {
          if (!mounted) return;
          const msg = e?.response?.data?.message || e?.message || 'Failed to load data';
          setError(msg);
        }
      });
    };

    load();
    return () => { mounted = false; };
  }, []);
  
  return (
    <>
      {/* Quick Links Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Links</Text>
        <View style={styles.quickLinksContainer}>
          <TouchableOpacity 
            style={styles.quickLinkCard}
            onPress={() => router.push("/Party Details/Party_ShowAll/All_Parties_Report" as any)}
            activeOpacity={0.8}
          >
            <View style={[styles.quickLinkIconContainer, { backgroundColor: '#FFF5F5' }]}>
              <Ionicons name="people" size={20} color="#c6040a" />
            </View>
            <Text style={styles.quickLinkText}>All Parties</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.quickLinkCard}
            onPress={() => router.push("/Party Details/PartyStatement/Statement")}
            activeOpacity={0.8}
          >
            <View style={[styles.quickLinkIconContainer, { backgroundColor: '#F0F8FF' }]}>
              <Ionicons name="document-text" size={20} color="#4a90a4" />
            </View>
            <Text style={styles.quickLinkText}>Statements</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickLinkCard}
            onPress={() => setShowComingSoonModal(true)}
            activeOpacity={0.8}
          >
            <View style={[styles.quickLinkIconContainer, { backgroundColor: '#F5F5F5' }]}>
              <Ionicons name="settings" size={20} color="#666" />
            </View>
            <Text style={styles.quickLinkText}>Party Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickLinkCard}
            onPress={() => onShowPartyDetailsShowAllModal?.()}
            activeOpacity={0.8}
          >
            <View style={[styles.quickLinkIconContainer, { backgroundColor: '#F0F8FF' }]}>
              <Ionicons name="apps" size={20} color="#4a90a4" />
            </View>
            <Text style={styles.quickLinkText}>Show All</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Party List with balances */}
      <View style={styles.partyListContainer}>
        {!loading && !error && (
          <Text style={styles.historyTitle}>Parties</Text>
        )}
        
        <ScrollView style={styles.transactionList}>
        {loading && <LoadingState message="Loading parties..." />}
        {!!error && !loading && (
          <View style={styles.centerBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      

        {!loading && !error && suppliers.map((s) => {
          const flow = (s.paymentStatus || '').toLowerCase();
          const isReceive = flow === 'receive';
          const amount = Number(s.openingBalance || 0);
          return (
            <TouchableOpacity
              key={s.id}
              style={styles.transactionItem}
              onPress={() => router.push(`/Party Details/Party_ShowAll/Party-details-view?supplierId=${s.id}&supplierName=${s.name}` as any)}
            >
              <View style={styles.transactionLeft}>
                <Text style={styles.transactionType}>{s.name}</Text>
                <Text style={styles.transactionDate}>{isReceive ? "You'll Get" : "You'll Give"}</Text>
              </View>
              <Text style={[styles.transactionAmount, { color: isReceive ? '#4CAF50' : '#d93b3b' }]}>{formatCurrency(amount)}</Text>
            </TouchableOpacity>
          );
        })}

        {/* Customers list with remaining balance (like party balance) */}
        {!loading && !error && customers.length > 0 && (
          <View style={{ marginTop: 16 }}>
            <Text style={{ marginBottom: 8, fontWeight: '600' }}>Customers</Text>
            {customers.map((c) => {
              const amount = Number(customerBalances[c.id] || 0);
              const isReceive = amount >= 0; // remainingAmount is non-negative in backend
              return (
                <TouchableOpacity
                  key={c.id}
                  style={styles.transactionItem}
                  onPress={() => router.push(`/Party-details-view?supplierId=${c.id}&supplierName=${c.name}` as any)}
                >
                  <View style={styles.transactionLeft}>
                    <Text style={styles.transactionType}>{c.name}</Text>
                    <Text style={styles.transactionDate}>{isReceive ? "You'll Get" : "You'll Give"}</Text>
                  </View>
                  <Text style={[styles.transactionAmount, { color: isReceive ? '#4CAF50' : '#d93b3b' }]}>{formatCurrency(amount)}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        </ScrollView>
      </View>

      {/* Coming Soon Modal */}
      <ComingSoonModal
        visible={showComingSoonModal}
        onClose={() => setShowComingSoonModal(false)}
        message="Party Settings feature will be available shortly."
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  section: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
  },
  quickLinksContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    flexWrap: "wrap",
    marginTop: 12,
    gap: 8,
  },
  quickLinkCard: {
    width: "23%",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderWidth: 1,
    borderColor: "#F5F5F5",
  },
  quickLinkIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  quickLinkText: {
    fontSize: 9,
    color: "#000",
    fontWeight: "500",
    textAlign: "center",
  },
  partyListContainer: {
    flex: 1,
    paddingTop: 6,
  },
  transactionList: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 0,
    paddingBottom: 16,
  },
  historyTitle: {
    paddingTop: 30,
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 20,
    marginTop: -20,
    textAlign:'left',
    paddingLeft:16
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    width: '100%', 
  },
  transactionLeft: {
    flex: 1,
  },
  transactionDate: {
    fontSize: 14,
    color: '#666',
  },
  transactionType: {
    fontSize: 14,
    color: '#000',
    marginTop: 4,
  },
  transactionAmount: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '600',
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  errorText: {
    color: '#d93b3b',
    fontWeight: '600',
  },
});

export default Main;
