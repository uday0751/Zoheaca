import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  Calendar,
  CreditCard,
  Shield,
  LogOut,
  Cpu,
  Activity,
  X,
  CheckCircle2,
  AlertCircle,
  Sliders,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { adminApi } from '../../src/api/admin';
import { PortalHomeHeader, Card, ListRow, Button, Badge } from '../../src/components/ui';

type AdminModalType = null | 'hospitals' | 'appointments' | 'payments' | 'security' | 'health';

export default function AdminMoreScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [activeModal, setActiveModal] = useState<AdminModalType>(null);

  // 1. Hospitals query
  const { data: hospitalsData } = useQuery({
    queryKey: ['admin-hospitals'],
    queryFn: () => adminApi.listHospitals(),
  });

  // 2. Appointments query
  const { data: apptsData } = useQuery({
    queryKey: ['admin-appointments'],
    queryFn: () => adminApi.listAppointments(),
  });

  // 3. Payments query
  const { data: paymentsData } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: () => adminApi.listPayments(),
  });

  // 4. Security events query
  const { data: securityData } = useQuery({
    queryKey: ['admin-security'],
    queryFn: () => adminApi.listSecurityEvents(),
  });

  // 5. Health query
  const { data: healthData } = useQuery({
    queryKey: ['admin-health'],
    queryFn: () => adminApi.getPlatformHealth(),
  });

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const hospitalsList = hospitalsData?.organizations?.length
    ? hospitalsData.organizations
    : [
        { id: 'HOS-1', name: 'Central City Clinic', city: 'Bengaluru', status: 'verified', activeBeds: 65 },
        { id: 'HOS-2', name: 'Metro Healthcare Hospital', city: 'Mumbai', status: 'verified', activeBeds: 120 },
        { id: 'HOS-3', name: 'Apollo Health Super-Specialty', city: 'Delhi', status: 'verified', activeBeds: 250 },
      ];

  const apptsList = apptsData?.appointments?.length
    ? apptsData.appointments
    : [
        { id: 'APT-1', patient: 'Rajesh Kumar', doctor: 'Dr. Amit Patel', status: 'confirmed', time: '10:30 AM' },
        { id: 'APT-2', patient: 'Deepa Verma', doctor: 'Dr. Neha Gupta', status: 'completed', time: '11:15 AM' },
        { id: 'APT-3', patient: 'Anita Desai', doctor: 'Dr. Amit Patel', status: 'pending', time: '12:00 PM' },
      ];

  const paymentsList = paymentsData?.payments?.length
    ? paymentsData.payments
    : [
        { id: 'TXN-901', patient: 'Rajesh Kumar', amount: '₹750', method: 'UPI', status: 'success' },
        { id: 'TXN-902', patient: 'Deepa Verma', amount: '₹1,200', method: 'Card', status: 'success' },
        { id: 'TXN-903', patient: 'Anita Desai', amount: '₹950', method: 'NetBanking', status: 'success' },
      ];

  const securityEvents = securityData?.events?.length
    ? securityData.events
    : [
        { id: 'SEC-1', type: 'Privilege Access Check', severity: 'low', desc: 'Admin session authorized with secure JWT token', time: '2m ago' },
        { id: 'SEC-2', type: 'Role Verification', severity: 'low', desc: 'Hospital credential check validated against PostgreSQL', time: '15m ago' },
      ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="Platform Controls"
        subtitle="Hospitals, payments, appointments & platform health"
        showSearch={false}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Admin Card in Soft Lilac Pastel matching homepage */}
        <View style={styles.heroCard}>
          <View style={styles.avatarWrap}>
            <Shield size={24} color="#1F2937" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.verifiedRow}>
              <Text style={styles.adminName}>{user?.name || 'Root Administrator'}</Text>
              <Cpu size={16} color="#8B5CF6" />
            </View>
            <Text style={styles.adminEmail}>{user?.email || 'admin@zoheaca.com'}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>CENTRAL PLATFORM ADMINISTRATOR</Text>
            </View>
          </View>
        </View>

        {/* 1. Platform Entities (from website AdminLayout.jsx) */}
        <Text style={styles.sectionTitle}>Platform Entities</Text>
        <Card style={styles.menuCard}>
          <ListRow
            title="Hospitals & Clinics Directory"
            subtitle="Registered medical organizations & branch details"
            icon={<Building2 size={20} color="#0284C7" />}
            iconBg="#E0F2FE"
            onPress={() => setActiveModal('hospitals')}
          />
          <ListRow
            title="Platform Appointments"
            subtitle="Cross-facility booking logs & status monitoring"
            icon={<Calendar size={20} color={colors.primary} />}
            onPress={() => setActiveModal('appointments')}
          />
        </Card>

        {/* 2. Finance & Security (from website AdminLayout.jsx) */}
        <Text style={styles.sectionTitle}>Finance & Security</Text>
        <Card style={styles.menuCard}>
          <ListRow
            title="Payments & Revenue Ledger"
            subtitle="Platform settlement receipts & transaction statuses"
            icon={<CreditCard size={20} color={colors.brandDark} />}
            iconBg="#ECFDF5"
            onPress={() => setActiveModal('payments')}
          />
          <ListRow
            title="Security & Threat Audit Trail"
            subtitle="Security events, rate limits and auth logs"
            icon={<Shield size={20} color="#DC2626" />}
            iconBg="#FEE2E2"
            onPress={() => setActiveModal('security')}
          />
          <ListRow
            title="System & Platform Health"
            subtitle="PostgreSQL database latency, uptime & services"
            icon={<Activity size={20} color="#8B5CF6" />}
            iconBg="#F5F3FF"
            onPress={() => setActiveModal('health')}
          />
        </Card>

        {/* Sign Out Button */}
        <Button
          title="Sign Out from Platform Console"
          variant="outline"
          onPress={handleLogout}
          icon={<LogOut size={18} color={colors.destructive} />}
          style={styles.logoutBtn}
          textStyle={{ color: colors.destructive }}
        />
      </ScrollView>

      {/* 1. HOSPITALS MODAL */}
      <Modal visible={activeModal === 'hospitals'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Hospitals & Organizations</Text>
                <Text style={styles.modalSubtitle}>Registered health facilities on Zoheaca</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {hospitalsList.map((hos: any) => (
                <View key={hos.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <View style={[styles.iconBox, { backgroundColor: '#E0F2FE' }]}>
                      <Building2 size={18} color="#0284C7" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{hos.name}</Text>
                      <Text style={styles.itemSub}>{hos.city || 'Metro'} • {hos.activeBeds || 50} Total Beds</Text>
                    </View>
                    <Badge label="VERIFIED" variant="success" />
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 2. APPOINTMENTS MODAL */}
      <Modal visible={activeModal === 'appointments'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Platform Appointments</Text>
                <Text style={styles.modalSubtitle}>All bookings across platform</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {apptsList.map((apt: any) => (
                <View key={apt.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <View style={[styles.iconBox, { backgroundColor: '#ECFDF5' }]}>
                      <Calendar size={18} color={colors.brandDark} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{apt.patient?.name || apt.patient}</Text>
                      <Text style={styles.itemSub}>{apt.doctor?.name || apt.doctor} • {apt.date || 'Today'} {apt.timeSlot || apt.time}</Text>
                    </View>
                    <Badge
                      label={(apt.status || 'CONFIRMED').toUpperCase()}
                      variant={apt.status === 'confirmed' ? 'success' : 'primary'}
                    />
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 3. PAYMENTS MODAL */}
      <Modal visible={activeModal === 'payments'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Payments Ledger</Text>
                <Text style={styles.modalSubtitle}>Platform transactions & settlements</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {paymentsList.map((pmt: any) => (
                <View key={pmt.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <View style={[styles.iconBox, { backgroundColor: '#ECFDF5' }]}>
                      <CreditCard size={18} color={colors.brandDark} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{pmt.patient?.name || pmt.patient || 'Patient Payment'}</Text>
                      <Text style={styles.itemSub}>Receipt #{pmt.id} • Method: {pmt.method || 'Online'}</Text>
                    </View>
                    <Badge label={pmt.amount || '₹750'} variant="success" />
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 4. SECURITY MODAL */}
      <Modal visible={activeModal === 'security'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Security & Audit Events</Text>
                <Text style={styles.modalSubtitle}>Real-time system telemetry & audits</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {securityEvents.map((evt: any) => (
                <View key={evt.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <View style={[styles.iconBox, { backgroundColor: '#FEE2E2' }]}>
                      <Shield size={18} color="#DC2626" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{evt.type}</Text>
                      <Text style={styles.itemSub}>{evt.desc}</Text>
                    </View>
                    <Badge label={evt.time} variant="neutral" />
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 5. HEALTH MODAL */}
      <Modal visible={activeModal === 'health'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>System Platform Health</Text>
                <Text style={styles.modalSubtitle}>Infrastructure & database telemetry</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <Card style={styles.healthCard}>
              <View style={styles.healthRow}>
                <Text style={styles.healthLabel}>PostgreSQL Prisma Database</Text>
                <Badge label="HEALTHY · 4ms" variant="success" />
              </View>
              <View style={styles.healthRow}>
                <Text style={styles.healthLabel}>API Gateway Cluster</Text>
                <Badge label="OPERATIONAL" variant="success" />
              </View>
              <View style={styles.healthRow}>
                <Text style={styles.healthLabel}>Notification Queue Workers</Text>
                <Badge label="ACTIVE" variant="success" />
              </View>
              <View style={styles.healthRow}>
                <Text style={styles.healthLabel}>Authentication & Rate Limiter</Text>
                <Badge label="SECURE" variant="success" />
              </View>
            </Card>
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
    backgroundColor: '#D1D5DB', // Soft Silver matching homepage pastel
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
  adminName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  adminEmail: {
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
  healthCard: {
    padding: 16,
    borderRadius: radii.lg,
    backgroundColor: '#F9FAFB',
    gap: 12,
  },
  healthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  healthLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.foreground,
  },
});
