import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Receipt,
  Search,
  CheckCircle2,
  Clock,
  X,
  CreditCard,
  Calendar,
  User,
  DollarSign,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { hospitalApi } from '../../src/api/hospital';
import { Card, Badge, Button } from '../../src/components/ui';

export default function HospitalBillingScreen() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<'All' | 'paid' | 'pending'>('All');
  const [search, setSearch] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);

  // Fetch real invoices from PostgreSQL API
  const { data: billingData, isLoading, refetch } = useQuery({
    queryKey: ['hospital-billing-page'],
    queryFn: () => hospitalApi.listInvoices(),
  });

  const handleRefresh = async () => {
    await refetch();
  };

  const invoicesList = billingData?.invoices?.length
    ? billingData.invoices
    : [
        {
          id: 'INV-1092',
          billNumber: 'BILL-1092',
          patient: 'Rajesh Kumar',
          doctor: 'Dr. Amit Patel',
          date: '26 Oct 2026',
          status: 'paid',
          amount: '₹12,450',
          category: 'Outpatient (OPD)',
          paymentMode: 'Razorpay (Online)',
          items: [
            { desc: 'Comprehensive Cardiology Consultation', amount: '₹750' },
            { desc: '12-Lead Electrocardiogram (ECG)', amount: '₹1,200' },
            { desc: 'Echocardiogram 2D Doppler Study', amount: '₹4,500' },
            { desc: 'Cardiac Pathology Profile (Lipid, Troponin)', amount: '₹6,000' },
          ],
        },
        {
          id: 'INV-1093',
          billNumber: 'BILL-1093',
          patient: 'Deepa Verma',
          doctor: 'Dr. Neha Gupta',
          date: '27 Oct 2026',
          status: 'pending',
          amount: '₹4,800',
          category: 'Outpatient (OPD)',
          paymentMode: 'Awaiting Settlement',
          items: [
            { desc: 'Orthopedic Post-Op Evaluation', amount: '₹800' },
            { desc: 'Digital Radiography (Knee Joint AP/Lat)', amount: '₹1,500' },
            { desc: 'Knee Joint Dressing & Mobility Brace', amount: '₹2,500' },
          ],
        },
        {
          id: 'INV-1094',
          billNumber: 'BILL-1094',
          patient: 'Anita Desai',
          doctor: 'Dr. Amit Patel',
          date: '27 Oct 2026',
          status: 'paid',
          amount: '₹18,500',
          category: 'Inpatient (Ward Stay)',
          paymentMode: 'UPI NetBanking',
          items: [
            { desc: 'Private Deluxe Suite Day 1 Charges', amount: '₹6,500' },
            { desc: 'Consultant Rounds & Vitals Monitoring', amount: '₹3,000' },
            { desc: 'IV Antibiotic Regimen & Infusion Supplies', amount: '₹5,200' },
            { desc: 'Chest CT High Resolution Scan', amount: '₹3,800' },
          ],
        },
      ];

  const filteredInvoices = invoicesList.filter((inv: any) => {
    if (statusFilter !== 'All' && inv.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const pName = inv.appointment?.patient?.name || inv.patient || '';
      const bNum = inv.billNumber || inv.id || '';
      return pName.toLowerCase().includes(q) || bNum.toLowerCase().includes(q);
    }
    return true;
  });

  const totalInvoiced = invoicesList.reduce((acc: number, inv: any) => {
    const raw = typeof inv.amount === 'string' ? inv.amount.replace(/[^0-9]/g, '') : inv.totalAmount || 0;
    return acc + Number(raw || 0);
  }, 0);

  const totalPaid = invoicesList
    .filter((inv: any) => inv.status === 'paid')
    .reduce((acc: number, inv: any) => {
      const raw = typeof inv.amount === 'string' ? inv.amount.replace(/[^0-9]/g, '') : inv.totalAmount || 0;
      return acc + Number(raw || 0);
    }, 0);

  const totalPending = totalInvoiced - totalPaid;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header with Back Navigation */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color="#111827" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Hospital Billing & Invoices</Text>
          <Text style={styles.headerSubtitle}>OPD & Inpatient revenue, receipts & balances</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        {/* Billing KPI Banner */}
        <Card style={styles.kpiCard}>
          <View style={styles.kpiRow}>
            <View style={styles.kpiCol}>
              <Text style={styles.kpiNum}>₹{totalInvoiced.toLocaleString('en-IN')}</Text>
              <Text style={styles.kpiLabel}>Total Billed</Text>
            </View>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiCol}>
              <Text style={[styles.kpiNum, { color: '#16A34A' }]}>₹{totalPaid.toLocaleString('en-IN')}</Text>
              <Text style={styles.kpiLabel}>Settled</Text>
            </View>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiCol}>
              <Text style={[styles.kpiNum, { color: '#D97706' }]}>₹{totalPending.toLocaleString('en-IN')}</Text>
              <Text style={styles.kpiLabel}>Outstanding</Text>
            </View>
          </View>
        </Card>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Search size={18} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search patient, invoice number..."
            value={search}
            onChangeText={setSearch}
            placeholderTextColor="#9CA3AF"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <X size={16} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>

        {/* Status Filter Pills */}
        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>FILTER:</Text>
          {(['All', 'paid', 'pending'] as const).map((s) => (
            <TouchableOpacity
              key={s}
              onPress={() => setStatusFilter(s)}
              style={[styles.pill, statusFilter === s && styles.pillActive]}
            >
              <Text style={[styles.pillText, statusFilter === s && styles.pillTextActive]}>
                {s.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Invoices List */}
        <Text style={styles.sectionHeader}>Invoices & Bills ({filteredInvoices.length})</Text>

        {filteredInvoices.map((inv: any) => {
          const isPaid = inv.status === 'paid';
          const patientName = inv.appointment?.patient?.name || inv.patient || 'Patient Invoice';
          const doctorName = inv.appointment?.doctor?.name || inv.doctor || 'Attending Doctor';
          const billNum = inv.billNumber || inv.id;
          const displayAmount = inv.amount || (inv.totalAmount ? `₹${inv.totalAmount}` : '₹0');

          return (
            <TouchableOpacity
              key={inv.id}
              activeOpacity={0.8}
              onPress={() => setSelectedInvoice(inv)}
              style={styles.invCard}
            >
              <View style={styles.invRow}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: isPaid ? '#DCFCE7' : '#FEF3C7' },
                  ]}
                >
                  <Receipt size={20} color={isPaid ? '#16A34A' : '#D97706'} />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.patientName}>{patientName}</Text>
                    <Text style={styles.amountText}>{displayAmount}</Text>
                  </View>
                  <Text style={styles.invMeta}>
                    {billNum} • {inv.category || 'Outpatient (OPD)'}
                  </Text>
                  <Text style={styles.dateMeta}>
                    Attending: {doctorName} • Date: {inv.date || 'Today'}
                  </Text>
                  <View style={styles.statusRow}>
                    <Badge
                      label={isPaid ? 'PAID & SETTLED' : 'PAYMENT PENDING'}
                      variant={isPaid ? 'success' : 'warning'}
                    />
                    <Text style={styles.viewDetail}>Tap to view line items →</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Invoice Detail Modal with Line Items */}
      <Modal visible={!!selectedInvoice} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Invoice Breakdown</Text>
                <Text style={styles.modalSubtitle}>
                  {selectedInvoice?.billNumber || selectedInvoice?.id} • {selectedInvoice?.category || 'Healthcare Services'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedInvoice(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <View style={styles.patientHeaderBox}>
              <Text style={styles.boxPatient}>
                {selectedInvoice?.appointment?.patient?.name || selectedInvoice?.patient}
              </Text>
              <Text style={styles.boxDoctor}>
                Attending: {selectedInvoice?.appointment?.doctor?.name || selectedInvoice?.doctor}
              </Text>
              <Text style={styles.boxMode}>
                Mode: {selectedInvoice?.paymentMode || (selectedInvoice?.status === 'paid' ? 'Online UPI' : 'Pending')}
              </Text>
            </View>

            <Text style={styles.lineItemsHeader}>Line Item Details</Text>
            <ScrollView style={{ maxHeight: 220 }} showsVerticalScrollIndicator={false}>
              {(selectedInvoice?.items || []).map((it: any, idx: number) => (
                <View key={idx} style={styles.lineItemRow}>
                  <Text style={styles.itemDesc}>{it.desc || it.description}</Text>
                  <Text style={styles.itemPrice}>
                    {typeof it.amount === 'string' ? it.amount : `₹${it.amount}`}
                  </Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Sanctioned Bill:</Text>
              <Text style={styles.totalVal}>
                {selectedInvoice?.amount || (selectedInvoice?.totalAmount ? `₹${selectedInvoice.totalAmount}` : '₹0')}
              </Text>
            </View>

            <Button
              title="Close Invoice Details"
              variant="outline"
              onPress={() => setSelectedInvoice(null)}
              style={{ marginTop: 14 }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 100,
    gap: 14,
  },
  kpiCard: {
    padding: 16,
    borderRadius: radii.xl,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  kpiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kpiCol: {
    flex: 1,
    alignItems: 'center',
  },
  kpiDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#CBD5E1',
  },
  kpiNum: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
  },
  kpiLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: radii.lg,
    paddingHorizontal: 12,
    height: 44,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
  },
  filterSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 0.5,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: '#F3F4F6',
  },
  pillActive: {
    backgroundColor: colors.brandDark,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    marginTop: 6,
  },
  invCard: {
    padding: 14,
    borderRadius: radii.xl,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  invRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  patientName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  amountText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  invMeta: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
    fontWeight: '600',
  },
  dateMeta: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 3,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  viewDetail: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  patientHeaderBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: radii.lg,
    padding: 12,
    marginBottom: 14,
    gap: 3,
  },
  boxPatient: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  boxDoctor: {
    fontSize: 12,
    color: '#4B5563',
  },
  boxMode: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
    marginTop: 2,
  },
  lineItemsHeader: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  lineItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  itemDesc: {
    fontSize: 12,
    color: '#374151',
    flex: 1,
    paddingRight: 8,
  },
  itemPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 2,
    borderTopColor: '#E5E7EB',
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  totalVal: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
  },
});
