import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Switch,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Clock,
  Award,
  Shield,
  LogOut,
  Stethoscope,
  Building,
  CheckCircle2,
  Calendar,
  DollarSign,
  X,
  FileCheck,
  Lock,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { PortalHomeHeader, Card, ListRow, Avatar, Button, Badge } from '../../src/components/ui';

type DoctorModalType = null | 'availability' | 'qualifications' | 'hospital' | 'clinic';

export default function DoctorProfileScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [isOnDuty, setIsOnDuty] = useState(true);
  const [instantBooking, setInstantBooking] = useState(true);
  const [activeModal, setActiveModal] = useState<DoctorModalType>(null);

  // Day schedules
  const [days, setDays] = useState([
    { day: 'Monday', active: true, hours: '09:00 AM - 05:00 PM' },
    { day: 'Tuesday', active: true, hours: '09:00 AM - 05:00 PM' },
    { day: 'Wednesday', active: true, hours: '09:00 AM - 05:00 PM' },
    { day: 'Thursday', active: true, hours: '09:00 AM - 05:00 PM' },
    { day: 'Friday', active: true, hours: '09:00 AM - 05:00 PM' },
    { day: 'Saturday', active: true, hours: '10:00 AM - 02:00 PM' },
    { day: 'Sunday', active: false, hours: 'Closed / Emergency Only' },
  ]);

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const toggleDay = (dayName: string) => {
    setDays((prev) =>
      prev.map((d) => (d.day === dayName ? { ...d, active: !d.active } : d))
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="Practice Profile"
        subtitle="Credentials, slots & practice settings"
        showSearch={false}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Doctor Hero Card with Pastel Background */}
        <View style={styles.heroCard}>
          <View style={styles.avatarWrap}>
            <Text style={styles.avatarLetter}>
              {user?.name?.charAt(0)?.toUpperCase() || 'D'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.verifiedRow}>
              <Text style={styles.doctorName}>Dr. {user?.name}</Text>
              <CheckCircle2 size={16} color={colors.primary} />
            </View>
            <Text style={styles.doctorEmail}>{user?.email}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>NMC LICENSED PRACTITIONER</Text>
            </View>
          </View>
        </View>

        {/* Live Duty & Slot Status Switches */}
        <Text style={styles.sectionTitle}>Consultation Controls</Text>
        <Card style={styles.settingsCard}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>On-Duty Status</Text>
              <Text style={styles.switchSub}>Allow patients to book and consult today</Text>
            </View>
            <Switch
              value={isOnDuty}
              onValueChange={setIsOnDuty}
              trackColor={{ false: '#E5E7EB', true: colors.brandDark }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Instant Slot Confirmation</Text>
              <Text style={styles.switchSub}>Automatically approve patient bookings</Text>
            </View>
            <Switch
              value={instantBooking}
              onValueChange={setInstantBooking}
              trackColor={{ false: '#E5E7EB', true: colors.brandDark }}
              thumbColor="#FFFFFF"
            />
          </View>
        </Card>

        {/* Practice Management Options */}
        <Text style={styles.sectionTitle}>Practice & Credentials</Text>
        <Card style={styles.menuCard}>
          <ListRow
            title="Availability & Working Hours"
            subtitle="Configure days of week, consultation buffer times"
            icon={<Clock size={20} color={colors.primary} />}
            onPress={() => setActiveModal('availability')}
          />
          <ListRow
            title="Qualifications & Specializations"
            subtitle="MBBS, MD certifications and clinical degrees"
            icon={<Award size={20} color={colors.accent} />}
            iconBg={colors.accentLight}
            onPress={() => setActiveModal('qualifications')}
          />
          <ListRow
            title="Hospital Affiliation"
            subtitle="Associated clinics and tertiary care centers"
            icon={<Building size={20} color="#8B5CF6" />}
            iconBg="#F5F3FF"
            onPress={() => setActiveModal('hospital')}
          />
          <ListRow
            title="Consultation Fee & Clinic"
            subtitle="Standard OPD rates, clinic location & room"
            icon={<DollarSign size={20} color={colors.primary} />}
            onPress={() => setActiveModal('clinic')}
          />
        </Card>

        {/* Sign Out Button */}
        <Button
          title="Sign Out from Doctor Console"
          variant="outline"
          onPress={handleLogout}
          icon={<LogOut size={18} color={colors.destructive} />}
          style={styles.logoutBtn}
          textStyle={{ color: colors.destructive }}
        />
      </ScrollView>

      {/* 1. Availability Modal */}
      <Modal visible={activeModal === 'availability'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Weekly Consultation Slots</Text>
                <Text style={styles.modalSubtitle}>Toggle days and working hours</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {days.map((d) => (
                <View key={d.day} style={styles.dayItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.dayTitle}>{d.day}</Text>
                    <Text style={styles.dayHours}>{d.hours}</Text>
                  </View>
                  <Switch
                    value={d.active}
                    onValueChange={() => toggleDay(d.day)}
                    trackColor={{ false: '#E5E7EB', true: colors.brandDark }}
                    thumbColor="#FFF"
                  />
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 2. Qualifications Modal */}
      <Modal visible={activeModal === 'qualifications'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Qualifications & License</Text>
                <Text style={styles.modalSubtitle}>National Medical Commission credentials</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <Card style={styles.modalCard}>
              <Text style={styles.credentialTitle}>MBBS, MD - General Medicine</Text>
              <Text style={styles.credentialSub}>All India Institute of Medical Sciences (AIIMS)</Text>
              <View style={styles.badgeRow}>
                <Badge label="NMC VERIFIED" variant="success" />
                <Badge label="12 YRS EXP" variant="info" />
              </View>
            </Card>

            <Card style={styles.modalCard}>
              <Text style={styles.credentialTitle}>Medical Council Registration</Text>
              <Text style={styles.credentialSub}>State Council Reg: #MCI-2014-98421</Text>
              <Text style={styles.credentialSub}>Active status verified with DPDP Registry</Text>
            </Card>
          </View>
        </View>
      </Modal>

      {/* 3. Hospital Affiliation Modal */}
      <Modal visible={activeModal === 'hospital'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Hospital Affiliations</Text>
                <Text style={styles.modalSubtitle}>Clinics and OPD practice locations</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <Card style={styles.modalCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <Building size={20} color={colors.primary} />
                <Text style={styles.credentialTitle}>Central City Clinic (Primary)</Text>
              </View>
              <Text style={styles.credentialSub}>Ward 4, MG Road, Health City, Bengaluru</Text>
              <Text style={styles.credentialSub}>Consultation Fee: ₹600 • OPD Chamber 204</Text>
            </Card>
          </View>
        </View>
      </Modal>

      {/* 4. Consultation Fee & Clinic Modal */}
      <Modal visible={activeModal === 'clinic'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Consultation Fee & Clinic</Text>
                <Text style={styles.modalSubtitle}>Practice rates & chamber details</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <Card style={styles.modalCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <DollarSign size={20} color={colors.primary} />
                <Text style={styles.credentialTitle}>Standard OPD Consultation Fee</Text>
              </View>
              <Text style={styles.credentialSub}>₹750 per visit (Includes follow-up within 7 days)</Text>
            </Card>

            <Card style={styles.modalCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <Building size={20} color={colors.primary} />
                <Text style={styles.credentialTitle}>Zoheaca Specialty Clinic (Chamber 304)</Text>
              </View>
              <Text style={styles.credentialSub}>Main Hospital Wing B, Healthcare Boulevard, Cyber City</Text>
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
    backgroundColor: '#E8F5A2',
    gap: 16,
  },
  avatarWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarLetter: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1F2937',
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  doctorEmail: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 2,
  },
  roleBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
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
  settingsCard: {
    padding: 16,
    borderRadius: radii.xl,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  switchSub: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 12,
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
  dayItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: radii.md,
    backgroundColor: '#F9FAFB',
    marginBottom: 8,
  },
  dayTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  dayHours: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  modalCard: {
    padding: 14,
    borderRadius: radii.lg,
    backgroundColor: '#F9FAFB',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  credentialTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  credentialSub: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 3,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
});
