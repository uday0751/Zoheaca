import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  BedDouble,
  UserPlus,
  Users,
  Receipt,
  FileText,
  Building,
  Building2,
  LogOut,
  ShieldCheck,
  X,
  Clock,
  Activity,
  HeartPulse,
  UserCheck,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { hospitalApi } from '../../src/api/hospital';
import { PortalHomeHeader, Card, ListRow, Button, Badge } from '../../src/components/ui';

type ActiveModalType =
  | null
  | 'beds'
  | 'admissions'
  | 'departments'
  | 'patients'
  | 'billing'
  | 'consultations'
  | 'staff'
  | 'activity';

export default function HospitalMoreScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [bedWardFilter, setBedWardFilter] = useState<'all' | 'icu' | 'general' | 'private'>('all');
  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientComplaint, setNewPatientComplaint] = useState('');

  // 1. Wards & Beds Query
  const { data: wardsData, refetch: refetchWards } = useQuery({
    queryKey: ['hospital-wards'],
    queryFn: () => hospitalApi.listWards(),
  });

  // 2. Admissions Query
  const { data: admissionsData, refetch: refetchAdmissions } = useQuery({
    queryKey: ['hospital-admissions'],
    queryFn: () => hospitalApi.listAdmissions({ status: 'admitted' }),
  });

  // 3. Departments Query
  const { data: deptData } = useQuery({
    queryKey: ['hospital-departments'],
    queryFn: () => hospitalApi.listDepartments(),
  });

  // 4. Patients Query
  const { data: patientsData } = useQuery({
    queryKey: ['hospital-patients'],
    queryFn: () => hospitalApi.listPatients(),
  });

  // 5. Billing Invoices Query
  const { data: billingData } = useQuery({
    queryKey: ['hospital-billing'],
    queryFn: () => hospitalApi.listInvoices(),
  });

  // 6. Consultations Query
  const { data: consultationsData } = useQuery({
    queryKey: ['hospital-consultations'],
    queryFn: () => hospitalApi.listConsultations(),
  });

  // 7. Staff Query
  const { data: staffData } = useQuery({
    queryKey: ['hospital-staff'],
    queryFn: () => hospitalApi.listStaff(),
  });

  // 8. Activity Logs Query
  const { data: activityData } = useQuery({
    queryKey: ['hospital-activity'],
    queryFn: () => hospitalApi.getActivity(),
  });

  // Local fallback beds list matching website wards
  const [localBeds, setLocalBeds] = useState([
    { id: 'BED-101', number: 'Bed 101', ward: 'icu', wardName: 'Intensive Care Unit (ICU)', status: 'occupied', patient: 'Rajesh Kumar' },
    { id: 'BED-102', number: 'Bed 102', ward: 'icu', wardName: 'Intensive Care Unit (ICU)', status: 'available', patient: null },
    { id: 'BED-201', number: 'Bed 201', ward: 'general', wardName: 'General Medical Ward', status: 'occupied', patient: 'Deepa Verma' },
    { id: 'BED-202', number: 'Bed 202', ward: 'general', wardName: 'General Medical Ward', status: 'available', patient: null },
    { id: 'BED-203', number: 'Bed 203', ward: 'general', wardName: 'General Medical Ward', status: 'maintenance', patient: null },
    { id: 'BED-301', number: 'Suite 301', ward: 'private', wardName: 'Private Deluxe Wing', status: 'occupied', patient: 'Anita Desai' },
    { id: 'BED-302', number: 'Suite 302', ward: 'private', wardName: 'Private Deluxe Wing', status: 'available', patient: null },
  ]);

  // Local fallback admissions
  const [localAdmissions, setLocalAdmissions] = useState([
    { id: 'ADM-101', patient: 'Rajesh Kumar', age: 52, ward: 'ICU', bed: 'Bed 101', doctor: 'Dr. Amit Patel', diagnosis: 'Acute Cardiac Observation', admittedAt: '26 Oct 2026' },
    { id: 'ADM-102', patient: 'Deepa Verma', age: 38, ward: 'General', bed: 'Bed 201', doctor: 'Dr. Neha Gupta', diagnosis: 'Post-Op Monitoring', admittedAt: '27 Oct 2026' },
    { id: 'ADM-103', patient: 'Anita Desai', age: 44, ward: 'Private', bed: 'Suite 301', doctor: 'Dr. Amit Patel', diagnosis: 'Pneumonia Care', admittedAt: '27 Oct 2026' },
  ]);

  const departmentsList = deptData?.departments?.length
    ? deptData.departments
    : [
        { id: 'DEP-1', name: 'Cardiology', head: 'Dr. Amit Patel', activeDoctors: 4, floor: 'Wing A - 3rd Floor' },
        { id: 'DEP-2', name: 'Neurology', head: 'Dr. Priya Sharma', activeDoctors: 3, floor: 'Wing B - 2nd Floor' },
        { id: 'DEP-3', name: 'Orthopedics', head: 'Dr. Neha Gupta', activeDoctors: 5, floor: 'Wing C - 1st Floor' },
        { id: 'DEP-4', name: 'General Medicine', head: 'Dr. Suresh Rao', activeDoctors: 6, floor: 'Wing A - Ground Floor' },
        { id: 'DEP-5', name: 'Pediatrics', head: 'Dr. Ananya Roy', activeDoctors: 3, floor: 'Wing B - 1st Floor' },
      ];

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const handleToggleBed = (bedId: string) => {
    setLocalBeds((prev) =>
      prev.map((b) => {
        if (b.id !== bedId) return b;
        if (b.status === 'available') return { ...b, status: 'occupied', patient: 'Walk-in Triage' };
        if (b.status === 'occupied') return { ...b, status: 'maintenance', patient: null };
        return { ...b, status: 'available', patient: null };
      })
    );
  };

  const handleAdmit = () => {
    if (!newPatientName.trim()) return;
    const newAdm = {
      id: `ADM-${Math.floor(100 + Math.random() * 900)}`,
      patient: newPatientName.trim(),
      age: 42,
      ward: 'General',
      bed: 'Bed 202',
      doctor: 'Dr. Amit Patel',
      diagnosis: newPatientComplaint.trim() || 'General Admission',
      admittedAt: 'Just Now',
    };
    setLocalAdmissions([newAdm, ...localAdmissions]);
    setNewPatientName('');
    setNewPatientComplaint('');
  };

  const handleDischarge = (admId: string) => {
    setLocalAdmissions((prev) => prev.filter((a) => a.id !== admId));
  };

  const filteredBeds = localBeds.filter((b) => bedWardFilter === 'all' || b.ward === bedWardFilter);

  const displayAdmissions = admissionsData?.admissions?.length ? admissionsData.admissions : localAdmissions;
  const displayStaff = staffData?.staff?.length
    ? staffData.staff
    : [
        { id: 'STF-1', name: 'Priya Sharma', role: 'Head Nurse', email: 'priya.nurse@zoheaca.com', status: 'Active' },
        { id: 'STF-2', name: 'Sunita Rao', role: 'Triage Incharge', email: 'sunita.opd@zoheaca.com', status: 'Active' },
        { id: 'STF-3', name: 'Kiran Deshmukh', role: 'Front Desk Lead', email: 'kiran.reception@zoheaca.com', status: 'Active' },
      ];

  const displayBilling = billingData?.invoices?.length
    ? billingData.invoices
    : [
        { id: 'INV-1092', patient: 'Rajesh Kumar', amount: '₹12,450', status: 'paid', date: '26 Oct 2026' },
        { id: 'INV-1093', patient: 'Deepa Verma', amount: '₹4,800', status: 'pending', date: '27 Oct 2026' },
        { id: 'INV-1094', patient: 'Anita Desai', amount: '₹18,500', status: 'paid', date: '27 Oct 2026' },
      ];

  const displayPatients = patientsData?.patients?.length
    ? patientsData.patients
    : [
        { id: 'PAT-1', name: 'Rajesh Kumar', phone: '+91 98765 43210', totalAppointments: 4, lastVisit: '26 Oct 2026' },
        { id: 'PAT-2', name: 'Deepa Verma', phone: '+91 98765 43211', totalAppointments: 2, lastVisit: '27 Oct 2026' },
        { id: 'PAT-3', name: 'Anita Desai', phone: '+91 98765 43212', totalAppointments: 6, lastVisit: '27 Oct 2026' },
      ];

  const displayActivity = activityData?.logs?.length
    ? activityData.logs
    : [
        { id: 'ACT-1', action: 'Appointment Confirmed', actor: 'Dr. Amit Patel', time: '10 mins ago', desc: 'Accepted consultation for Rajesh Kumar' },
        { id: 'ACT-2', action: 'Bed Status Updated', actor: 'Staff Sunita', time: '25 mins ago', desc: 'Bed 102 marked available' },
        { id: 'ACT-3', action: 'Patient Admitted', actor: 'Front Desk', time: '1 hour ago', desc: 'Admitted Anita Desai to Private Wing' },
      ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="Facility Operations"
        subtitle="Inpatient wards, departments, billing & clinical administration"
        showSearch={false}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Facility Card in Warm Peach Pastel matching homepage */}
        <View style={styles.heroCard}>
          <View style={styles.avatarWrap}>
            <Building size={24} color="#1F2937" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.verifiedRow}>
              <Text style={styles.facilityName}>{user?.name || 'Central City Clinic'}</Text>
              <ShieldCheck size={16} color={colors.primary} />
            </View>
            <Text style={styles.facilityEmail}>{user?.email || 'hospital@zoheaca.com'}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{user?.role?.toUpperCase()} OPERATIONS</Text>
            </View>
          </View>
        </View>

        {/* 1. OPERATIONS (from website HospitalLayout.jsx) */}
        <Text style={styles.sectionTitle}>Operations</Text>
        <Card style={styles.menuCard}>
          <ListRow
            title="Beds & Wards"
            subtitle="Live bed occupancy, ICU, General & Private wings"
            icon={<BedDouble size={20} color={colors.primary} />}
            onPress={() => router.push('/(hospital)/beds')}
          />
          <ListRow
            title="Inpatient Admissions"
            subtitle="Admit patient, bed allocation & discharge management"
            icon={<UserPlus size={20} color={colors.accent} />}
            iconBg={colors.accentLight}
            onPress={() => setActiveModal('admissions')}
          />
          <ListRow
            title="Hospital Departments"
            subtitle="Cardiology, Neurology, Orthopedics & specialties"
            icon={<Building2 size={20} color="#8B5CF6" />}
            iconBg="#F5F3FF"
            onPress={() => setActiveModal('departments')}
          />
          <ListRow
            title="Patient Directory"
            subtitle="Registered patients, visit history & records"
            icon={<Users size={20} color="#0284C7" />}
            iconBg="#E0F2FE"
            onPress={() => setActiveModal('patients')}
          />
        </Card>

        {/* 2. CLINICAL (from website HospitalLayout.jsx) */}
        <Text style={styles.sectionTitle}>Clinical</Text>
        <Card style={styles.menuCard}>
          <ListRow
            title="Consultations & Notes"
            subtitle="OPD diagnosis notes, vitals & case observations"
            icon={<HeartPulse size={20} color="#DC2626" />}
            iconBg="#FEE2E2"
            onPress={() => setActiveModal('consultations')}
          />
          <ListRow
            title="Prescriptions Issued"
            subtitle="Electronic prescriptions and medicine dosages"
            icon={<FileText size={20} color={colors.primary} />}
            onPress={() => setActiveModal('consultations')}
          />
        </Card>

        {/* 3. FINANCE & MANAGEMENT (from website HospitalLayout.jsx) */}
        <Text style={styles.sectionTitle}>Finance & Administration</Text>
        <Card style={styles.menuCard}>
          <ListRow
            title="Billing & Invoices"
            subtitle="Invoices, paid receipts & outstanding charges"
            icon={<Receipt size={20} color={colors.brandDark} />}
            iconBg="#ECFDF5"
            onPress={() => router.push('/(hospital)/billing')}
          />
          <ListRow
            title="Hospital Staff"
            subtitle="Nursing roster, front desk and facility administrators"
            icon={<UserCheck size={20} color="#D97706" />}
            iconBg="#FEF3C7"
            onPress={() => setActiveModal('staff')}
          />
          <ListRow
            title="Activity Audit Logs"
            subtitle="Real-time audit trail of all staff and clinical events"
            icon={<Activity size={20} color="#6366F1" />}
            iconBg="#EEF2FF"
            onPress={() => setActiveModal('activity')}
          />
        </Card>

        {/* Sign Out Button */}
        <Button
          title="Sign Out from Facility Console"
          variant="outline"
          onPress={handleLogout}
          icon={<LogOut size={18} color={colors.destructive} />}
          style={styles.logoutBtn}
          textStyle={{ color: colors.destructive }}
        />
      </ScrollView>

      {/* 1. BEDS & WARDS MODAL */}
      <Modal visible={activeModal === 'beds'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Beds & Wards Matrix</Text>
                <Text style={styles.modalSubtitle}>Tap bed to change: Available ↔ Occupied ↔ Maintenance</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <View style={styles.wardFilterRow}>
              {(['all', 'icu', 'general', 'private'] as const).map((w) => (
                <TouchableOpacity
                  key={w}
                  onPress={() => setBedWardFilter(w)}
                  style={[styles.wardPill, bedWardFilter === w && styles.wardPillActive]}
                >
                  <Text style={[styles.wardPillText, bedWardFilter === w && styles.wardPillTextActive]}>
                    {w.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {filteredBeds.map((bed) => {
                const badgeVariant =
                  bed.status === 'occupied' ? 'primary' : bed.status === 'available' ? 'success' : 'warning';
                return (
                  <TouchableOpacity
                    key={bed.id}
                    onPress={() => handleToggleBed(bed.id)}
                    style={styles.itemCard}
                    activeOpacity={0.8}
                  >
                    <View style={styles.itemRow}>
                      <View
                        style={[
                          styles.iconBox,
                          { backgroundColor: bed.status === 'occupied' ? '#FEE2E2' : bed.status === 'available' ? '#DCFCE7' : '#FEF3C7' },
                        ]}
                      >
                        <BedDouble
                          size={18}
                          color={bed.status === 'occupied' ? '#DC2626' : bed.status === 'available' ? '#16A34A' : '#D97706'}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{bed.number}</Text>
                        <Text style={styles.itemSub}>{bed.wardName}</Text>
                        <Text style={styles.itemMeta}>
                          {bed.patient ? `Occupied by: ${bed.patient}` : 'Available for immediate admission'}
                        </Text>
                      </View>
                      <Badge label={bed.status.toUpperCase()} variant={badgeVariant as any} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 2. ADMISSIONS MODAL */}
      <Modal visible={activeModal === 'admissions'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Inpatient Admissions</Text>
                <Text style={styles.modalSubtitle}>Intake paperwork & active inpatient registry</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            {/* Admit Form */}
            <View style={styles.formBox}>
              <Text style={styles.formLabel}>Admit Patient</Text>
              <TextInput
                placeholder="Patient Full Name..."
                value={newPatientName}
                onChangeText={setNewPatientName}
                style={styles.inputField}
                placeholderTextColor="#9CA3AF"
              />
              <TextInput
                placeholder="Chief Complaint / Diagnosis..."
                value={newPatientComplaint}
                onChangeText={setNewPatientComplaint}
                style={styles.inputField}
                placeholderTextColor="#9CA3AF"
              />
              <Button title="Confirm Admission" size="sm" onPress={handleAdmit} />
            </View>

            <ScrollView style={{ maxHeight: 260 }} showsVerticalScrollIndicator={false}>
              {displayAdmissions.map((adm: any) => (
                <View key={adm.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <View style={[styles.iconBox, { backgroundColor: '#E0F2FE' }]}>
                      <UserPlus size={18} color="#0284C7" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{adm.patient?.name || adm.patient}</Text>
                      <Text style={styles.itemSub}>Bed: {adm.bed?.bedNumber || adm.bed || 'Ward Bed'} • {adm.diagnosis || 'Medical Care'}</Text>
                      <Text style={styles.itemMeta}>Admitted: {adm.admittedAt || 'Active'}</Text>
                    </View>
                    <Button
                      title="Discharge"
                      size="sm"
                      variant="outline"
                      onPress={() => handleDischarge(adm.id)}
                    />
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 3. DEPARTMENTS MODAL */}
      <Modal visible={activeModal === 'departments'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Hospital Departments</Text>
                <Text style={styles.modalSubtitle}>Clinical divisions and specialized units</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {departmentsList.map((dep: any) => (
                <View key={dep.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <View style={[styles.iconBox, { backgroundColor: '#F5F3FF' }]}>
                      <Building2 size={18} color="#8B5CF6" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{dep.name}</Text>
                      <Text style={styles.itemSub}>Head: {dep.head || 'Consultant In-Charge'} • {dep.floor || 'Clinical Wing'}</Text>
                    </View>
                    <Badge label="ACTIVE" variant="success" />
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 4. PATIENT DIRECTORY MODAL */}
      <Modal visible={activeModal === 'patients'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Hospital Patient Directory</Text>
                <Text style={styles.modalSubtitle}>Registered patients and encounter history</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {displayPatients.map((pat: any) => (
                <View key={pat.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <View style={[styles.iconBox, { backgroundColor: '#E0F2FE' }]}>
                      <Users size={18} color="#0284C7" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{pat.name}</Text>
                      <Text style={styles.itemSub}>{pat.phone || pat.email || 'Registered Patient'}</Text>
                      <Text style={styles.itemMeta}>Visits: {pat.totalAppointments || 1} • Last: {pat.lastVisit || 'Recent'}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 5. BILLING & INVOICES MODAL */}
      <Modal visible={activeModal === 'billing'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Hospital Billing & Invoices</Text>
                <Text style={styles.modalSubtitle}>OPD & Inpatient billing ledger</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {displayBilling.map((inv: any) => (
                <View key={inv.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <View style={[styles.iconBox, { backgroundColor: '#ECFDF5' }]}>
                      <Receipt size={18} color={colors.brandDark} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{inv.appointment?.patient?.name || inv.patient || 'Patient Invoice'}</Text>
                      <Text style={styles.itemSub}>Invoice #{inv.id} • Date: {inv.issuedDate || inv.date || 'Recent'}</Text>
                      <Text style={styles.itemMeta}>Amount: {inv.totalAmount ? `₹${inv.totalAmount}` : inv.amount}</Text>
                    </View>
                    <Badge
                      label={(inv.status || 'PAID').toUpperCase()}
                      variant={inv.status === 'paid' ? 'success' : 'warning'}
                    />
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 6. CONSULTATIONS MODAL */}
      <Modal visible={activeModal === 'consultations'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Consultations & Prescriptions</Text>
                <Text style={styles.modalSubtitle}>Doctor encounter records & issued medications</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              <View style={styles.itemCard}>
                <View style={styles.itemRow}>
                  <View style={[styles.iconBox, { backgroundColor: '#FEE2E2' }]}>
                    <HeartPulse size={18} color="#DC2626" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>Dr. Amit Patel • Cardiology</Text>
                    <Text style={styles.itemSub}>Patient: Rajesh Kumar • Follow-up Consultation</Text>
                    <Text style={styles.itemMeta}>Prescribed: Tab Atorvastatin 20mg, Tab Metoprolol 25mg</Text>
                  </View>
                  <Badge label="COMPLETED" variant="success" />
                </View>
              </View>

              <View style={styles.itemCard}>
                <View style={styles.itemRow}>
                  <View style={[styles.iconBox, { backgroundColor: '#FEE2E2' }]}>
                    <HeartPulse size={18} color="#DC2626" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>Dr. Neha Gupta • Orthopedics</Text>
                    <Text style={styles.itemSub}>Patient: Deepa Verma • Post-Surgical Dressing</Text>
                    <Text style={styles.itemMeta}>Prescribed: Tab Ibuprofen 400mg, Calcium + Vit D3</Text>
                  </View>
                  <Badge label="COMPLETED" variant="success" />
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 7. STAFF MODAL */}
      <Modal visible={activeModal === 'staff'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Hospital Staff Directory</Text>
                <Text style={styles.modalSubtitle}>Nurses, receptionists & clinical staff</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {displayStaff.map((stf: any) => (
                <View key={stf.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <View style={[styles.iconBox, { backgroundColor: '#FEF3C7' }]}>
                      <Users size={18} color="#D97706" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{stf.name || stf.user?.name}</Text>
                      <Text style={styles.itemSub}>{stf.role || 'Staff Member'} • {stf.email || stf.user?.email}</Text>
                    </View>
                    <Badge label="ON DUTY" variant="success" />
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 8. ACTIVITY LOGS MODAL */}
      <Modal visible={activeModal === 'activity'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Facility Activity Audit Logs</Text>
                <Text style={styles.modalSubtitle}>Timestamped audit trail of hospital events</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {displayActivity.map((act: any) => (
                <View key={act.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <View style={[styles.iconBox, { backgroundColor: '#EEF2FF' }]}>
                      <Activity size={18} color="#6366F1" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{act.action || act.description}</Text>
                      <Text style={styles.itemSub}>{act.desc || act.description || 'Facility event logged'}</Text>
                      <Text style={styles.itemMeta}>By {act.actor || act.actorName || 'Staff'} • {act.time || act.createdAt || 'Recent'}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 110,
    gap: 16,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: radii.xl,
    backgroundColor: '#F7BD82', // Warm Peach pastel matching homepage
    gap: 16,
  },
  avatarWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  facilityName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  facilityEmail: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 2,
  },
  roleBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.md,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  roleText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: 0.5,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.foreground,
    letterSpacing: -0.2,
  },
  menuCard: {
    borderRadius: radii.xl,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    padding: 6,
  },
  logoutBtn: {
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginTop: 8,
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
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.foreground,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  wardFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  wardPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: '#F3F4F6',
  },
  wardPillActive: {
    backgroundColor: colors.brandDark,
  },
  wardPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  wardPillTextActive: {
    color: '#FFFFFF',
  },
  itemCard: {
    padding: 12,
    borderRadius: radii.lg,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    marginBottom: 10,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  itemSub: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  itemMeta: {
    fontSize: 11,
    color: colors.primary,
    marginTop: 3,
    fontWeight: '600',
  },
  formBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: radii.lg,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    gap: 8,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.foreground,
  },
  inputField: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: radii.md,
    paddingHorizontal: 10,
    height: 38,
    fontSize: 13,
    color: colors.foreground,
  },
});
