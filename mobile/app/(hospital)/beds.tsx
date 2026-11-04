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
  BedDouble,
  Search,
  CheckCircle2,
  AlertCircle,
  Plus,
  X,
  Filter,
  SlidersHorizontal,
  Check,
  ChevronDown,
  Building2,
  Activity,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { hospitalApi } from '../../src/api/hospital';
import { Card, Badge, Button } from '../../src/components/ui';

type ActiveFilterModal = null | 'ward' | 'status';

export default function HospitalBedsScreen() {
  const router = useRouter();
  const [selectedWard, setSelectedWard] = useState<'all' | 'icu' | 'general' | 'private'>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'available' | 'occupied' | 'maintenance'>('all');
  const [search, setSearch] = useState('');
  const [activeFilterModal, setActiveFilterModal] = useState<ActiveFilterModal>(null);

  // Fetch real wards and beds from PostgreSQL API
  const { data: wardsData, isLoading, refetch } = useQuery({
    queryKey: ['hospital-wards-page'],
    queryFn: () => hospitalApi.listWards(),
  });

  const { data: availabilityData, refetch: refetchAvail } = useQuery({
    queryKey: ['hospital-beds-avail'],
    queryFn: () => hospitalApi.getBedAvailability(),
  });

  const handleRefresh = async () => {
    await Promise.all([refetch(), refetchAvail()]);
  };

  // Local state beds with interactive status toggling
  const [bedsList, setBedsList] = useState([
    { id: 'BED-101', number: 'Bed 101', ward: 'icu', wardName: 'Intensive Care Unit (ICU)', status: 'occupied', patient: 'Rajesh Kumar', doctor: 'Dr. Amit Patel' },
    { id: 'BED-102', number: 'Bed 102', ward: 'icu', wardName: 'Intensive Care Unit (ICU)', status: 'available', patient: null, doctor: null },
    { id: 'BED-103', number: 'Bed 103', ward: 'icu', wardName: 'Intensive Care Unit (ICU)', status: 'maintenance', patient: null, doctor: null },
    { id: 'BED-201', number: 'Bed 201', ward: 'general', wardName: 'General Medical Ward', status: 'occupied', patient: 'Deepa Verma', doctor: 'Dr. Neha Gupta' },
    { id: 'BED-202', number: 'Bed 202', ward: 'general', wardName: 'General Medical Ward', status: 'available', patient: null, doctor: null },
    { id: 'BED-203', number: 'Bed 203', ward: 'general', wardName: 'General Medical Ward', status: 'available', patient: null, doctor: null },
    { id: 'BED-204', number: 'Bed 204', ward: 'general', wardName: 'General Medical Ward', status: 'maintenance', patient: null, doctor: null },
    { id: 'BED-301', number: 'Suite 301', ward: 'private', wardName: 'Private Deluxe Wing', status: 'occupied', patient: 'Anita Desai', doctor: 'Dr. Amit Patel' },
    { id: 'BED-302', number: 'Suite 302', ward: 'private', wardName: 'Private Deluxe Wing', status: 'available', patient: null, doctor: null },
  ]);

  const handleToggleBed = (bedId: string) => {
    setBedsList((prev) =>
      prev.map((b) => {
        if (b.id !== bedId) return b;
        if (b.status === 'available') {
          return { ...b, status: 'occupied', patient: 'Walk-in Intake', doctor: 'Dr. Amit Patel' };
        }
        if (b.status === 'occupied') {
          return { ...b, status: 'maintenance', patient: null, doctor: null };
        }
        return { ...b, status: 'available', patient: null, doctor: null };
      })
    );
  };

  const filteredBeds = bedsList.filter((b) => {
    if (selectedWard !== 'all' && b.ward !== selectedWard) return false;
    if (selectedStatus !== 'all' && b.status !== selectedStatus) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        b.number.toLowerCase().includes(q) ||
        b.wardName.toLowerCase().includes(q) ||
        (b.patient && b.patient.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const totalBeds = bedsList.length;
  const availableBeds = bedsList.filter((b) => b.status === 'available').length;
  const occupiedBeds = bedsList.filter((b) => b.status === 'occupied').length;
  const maintenanceBeds = bedsList.filter((b) => b.status === 'maintenance').length;

  const wardLabels: Record<string, string> = {
    all: 'All Wards',
    icu: 'ICU',
    general: 'General',
    private: 'Private',
  };

  const statusLabels: Record<string, string> = {
    all: 'All Status',
    available: 'Available',
    occupied: 'Occupied',
    maintenance: 'Cleaning',
  };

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
          <Text style={styles.headerTitle}>Beds & Wards Matrix</Text>
          <Text style={styles.headerSubtitle}>Live facility bed occupancy and status</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        {/* Occupancy KPI Summary Banner */}
        <Card style={styles.kpiCard}>
          <View style={styles.kpiRow}>
            <View style={styles.kpiCol}>
              <Text style={styles.kpiNum}>{totalBeds}</Text>
              <Text style={styles.kpiLabel}>Total Beds</Text>
            </View>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiCol}>
              <Text style={[styles.kpiNum, { color: '#16A34A' }]}>{availableBeds}</Text>
              <Text style={styles.kpiLabel}>Available</Text>
            </View>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiCol}>
              <Text style={[styles.kpiNum, { color: '#DC2626' }]}>{occupiedBeds}</Text>
              <Text style={styles.kpiLabel}>Occupied</Text>
            </View>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiCol}>
              <Text style={[styles.kpiNum, { color: '#D97706' }]}>{maintenanceBeds}</Text>
              <Text style={styles.kpiLabel}>Cleaning</Text>
            </View>
          </View>
        </Card>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Search size={18} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search bed number, ward, or patient..."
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

        {/* TWO SEPARATE FILTER OPTIONS */}
        <View style={styles.dualFilterRow}>
          {/* 1. SEPARATE WARD FILTER BUTTON */}
          <TouchableOpacity
            style={[styles.filterSelectBtn, selectedWard !== 'all' && styles.filterSelectBtnActive]}
            onPress={() => setActiveFilterModal('ward')}
            activeOpacity={0.8}
          >
            <View style={[styles.filterIconCircle, selectedWard !== 'all' && styles.filterIconCircleActive]}>
              <Building2 size={15} color={selectedWard !== 'all' ? '#FFFFFF' : '#4B5563'} />
            </View>
            <View style={styles.filterTextWrap}>
              <Text style={styles.filterSmallLabel}>WARD FILTER</Text>
              <Text
                style={[styles.filterValueText, selectedWard !== 'all' && styles.filterValueTextActive]}
                numberOfLines={1}
              >
                {wardLabels[selectedWard] || 'All Wards'}
              </Text>
            </View>
            {selectedWard !== 'all' ? (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  setSelectedWard('all');
                }}
                style={styles.resetMiniBtn}
              >
                <X size={14} color="#047857" />
              </TouchableOpacity>
            ) : (
              <ChevronDown size={15} color="#9CA3AF" />
            )}
          </TouchableOpacity>

          {/* 2. SEPARATE STATUS FILTER BUTTON */}
          <TouchableOpacity
            style={[styles.filterSelectBtn, selectedStatus !== 'all' && styles.filterSelectBtnActive]}
            onPress={() => setActiveFilterModal('status')}
            activeOpacity={0.8}
          >
            <View style={[styles.filterIconCircle, selectedStatus !== 'all' && styles.filterIconCircleActive]}>
              <CheckCircle2 size={15} color={selectedStatus !== 'all' ? '#FFFFFF' : '#4B5563'} />
            </View>
            <View style={styles.filterTextWrap}>
              <Text style={styles.filterSmallLabel}>STATUS FILTER</Text>
              <Text
                style={[styles.filterValueText, selectedStatus !== 'all' && styles.filterValueTextActive]}
                numberOfLines={1}
              >
                {statusLabels[selectedStatus] || 'All Status'}
              </Text>
            </View>
            {selectedStatus !== 'all' ? (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  setSelectedStatus('all');
                }}
                style={styles.resetMiniBtn}
              >
                <X size={14} color="#047857" />
              </TouchableOpacity>
            ) : (
              <ChevronDown size={15} color="#9CA3AF" />
            )}
          </TouchableOpacity>
        </View>

        {/* Beds List Header */}
        <View style={styles.listHeaderRow}>
          <Text style={styles.sectionHeader}>Beds ({filteredBeds.length})</Text>
          {(selectedWard !== 'all' || selectedStatus !== 'all') && (
            <TouchableOpacity
              onPress={() => {
                setSelectedWard('all');
                setSelectedStatus('all');
              }}
              style={styles.clearAllBtn}
            >
              <Text style={styles.clearAllText}>Clear Filters</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.helperText}>Tap any bed to cycle status: Available → Occupied → Maintenance</Text>

        {filteredBeds.map((bed) => {
          const isOccupied = bed.status === 'occupied';
          const isAvail = bed.status === 'available';
          const badgeVariant = isOccupied ? 'primary' : isAvail ? 'success' : 'warning';

          return (
            <TouchableOpacity
              key={bed.id}
              activeOpacity={0.8}
              onPress={() => handleToggleBed(bed.id)}
              style={styles.bedCard}
            >
              <View style={styles.bedRow}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: isOccupied ? '#FEE2E2' : isAvail ? '#DCFCE7' : '#FEF3C7' },
                  ]}
                >
                  <BedDouble
                    size={20}
                    color={isOccupied ? '#DC2626' : isAvail ? '#16A34A' : '#D97706'}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.bedNumber}>{bed.number}</Text>
                    <Badge label={bed.status.toUpperCase()} variant={badgeVariant as any} />
                  </View>
                  <Text style={styles.wardTitle}>{bed.wardName}</Text>
                  {isOccupied && bed.patient ? (
                    <Text style={styles.patientMeta}>
                      Admitted: <Text style={{ fontWeight: '700', color: '#111827' }}>{bed.patient}</Text>
                      {bed.doctor ? ` • Attending: ${bed.doctor}` : ''}
                    </Text>
                  ) : (
                    <Text style={styles.availMeta}>
                      {isAvail ? 'Ready for immediate patient intake' : 'Under sanitization & maintenance'}
                    </Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* MODAL 1: SEPARATE WARD FILTER MODAL */}
      <Modal visible={activeFilterModal === 'ward'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Filter by Ward</Text>
                <Text style={styles.modalSubtitle}>Choose clinical division or wing</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveFilterModal(null)} style={styles.closeBtn}>
                <X size={20} color="#111827" />
              </TouchableOpacity>
            </View>

            <View style={styles.optionList}>
              {[
                { key: 'all', title: 'All Wards', sub: 'View beds across entire hospital' },
                { key: 'icu', title: 'Intensive Care Unit (ICU)', sub: 'Critical & cardiac care beds' },
                { key: 'general', title: 'General Medical Ward', sub: 'Multi-specialty patient beds' },
                { key: 'private', title: 'Private Deluxe Wing', sub: 'Private rooms & deluxe suites' },
              ].map((item) => {
                const isSelected = selectedWard === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    onPress={() => {
                      setSelectedWard(item.key as any);
                      setActiveFilterModal(null);
                    }}
                    style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.optionTitle, isSelected && styles.optionTitleSelected]}>
                        {item.title}
                      </Text>
                      <Text style={styles.optionSub}>{item.sub}</Text>
                    </View>
                    {isSelected && (
                      <View style={styles.checkWrap}>
                        <Check size={16} color="#FFFFFF" strokeWidth={2.8} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Button
              title="Close"
              variant="outline"
              onPress={() => setActiveFilterModal(null)}
              style={{ marginTop: 14 }}
            />
          </View>
        </View>
      </Modal>

      {/* MODAL 2: SEPARATE STATUS FILTER MODAL */}
      <Modal visible={activeFilterModal === 'status'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Filter by Status</Text>
                <Text style={styles.modalSubtitle}>Filter by occupancy and availability</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveFilterModal(null)} style={styles.closeBtn}>
                <X size={20} color="#111827" />
              </TouchableOpacity>
            </View>

            <View style={styles.optionList}>
              {[
                { key: 'all', title: 'All Statuses', sub: 'Show available, occupied and cleaning beds' },
                { key: 'available', title: 'Available Only', sub: 'Vacant beds ready for intake' },
                { key: 'occupied', title: 'Occupied Only', sub: 'Currently admitted patients' },
                { key: 'maintenance', title: 'Maintenance & Cleaning', sub: 'Undergoing sanitization' },
              ].map((item) => {
                const isSelected = selectedStatus === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    onPress={() => {
                      setSelectedStatus(item.key as any);
                      setActiveFilterModal(null);
                    }}
                    style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.optionTitle, isSelected && styles.optionTitleSelected]}>
                        {item.title}
                      </Text>
                      <Text style={styles.optionSub}>{item.sub}</Text>
                    </View>
                    {isSelected && (
                      <View style={styles.checkWrap}>
                        <Check size={16} color="#FFFFFF" strokeWidth={2.8} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Button
              title="Close"
              variant="outline"
              onPress={() => setActiveFilterModal(null)}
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
    fontSize: 18,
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
  dualFilterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterSelectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: radii.xl,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  filterSelectBtnActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  filterIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterIconCircleActive: {
    backgroundColor: '#047857',
  },
  filterTextWrap: {
    flex: 1,
  },
  filterSmallLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  filterValueText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginTop: 1,
  },
  filterValueTextActive: {
    color: '#047857',
    fontWeight: '800',
  },
  resetMiniBtn: {
    padding: 4,
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  clearAllBtn: {
    paddingVertical: 4,
  },
  clearAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },
  helperText: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: -8,
  },
  bedCard: {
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
  bedRow: {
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
  bedNumber: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  wardTitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
    fontWeight: '500',
  },
  patientMeta: {
    fontSize: 12,
    color: '#374151',
    marginTop: 6,
  },
  availMeta: {
    fontSize: 11,
    color: '#16A34A',
    fontWeight: '600',
    marginTop: 6,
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
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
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
  optionList: {
    gap: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: radii.xl,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  optionCardSelected: {
    backgroundColor: '#ECFDF5',
    borderColor: '#047857',
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  optionTitleSelected: {
    color: '#047857',
    fontWeight: '800',
  },
  optionSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  checkWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#047857',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
