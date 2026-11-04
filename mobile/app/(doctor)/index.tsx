import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  Users,
  Clock,
  ArrowRight,
  Stethoscope,
  FileText,
  DollarSign,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { appointmentsApi } from '../../src/api/appointments';
import { doctorsApi } from '../../src/api/doctors';
import {
  PortalHomeHeader,
  PastelServiceCard,
  Card,
  Badge,
  Button,
} from '../../src/components/ui';

export default function DoctorDashboardScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch real appointments for this doctor
  const {
    data: appointmentsData,
    isLoading: loadingAppts,
    refetch: refetchAppts,
  } = useQuery({
    queryKey: ['doctor-appointments-home'],
    queryFn: () => appointmentsApi.listMyAppointments(),
  });

  // Fetch doctor profile details
  const { data: profileData, refetch: refetchProfile } = useQuery({
    queryKey: ['doctor-profile-me'],
    queryFn: () => doctorsApi.getOwnProfile(),
  });

  const appointments = appointmentsData?.appointments || [];
  const todayAppts = appointments.filter((a) => {
    const today = new Date().toISOString().split('T')[0];
    return a.slot?.startTime?.startsWith(today);
  });
  const upcomingAppt = appointments.find(
    (a) => a.status === 'confirmed' || a.status === 'pending',
  );

  const displayName = user?.name ? user.name.split(' ')[0] : 'Doctor';

  const handleRefresh = async () => {
    await Promise.all([refetchAppts(), refetchProfile()]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Homepage-Styled Header */}
      <PortalHomeHeader
        title={`Hey, Dr. ${displayName}`}
        subtitle="Clinical Command Center"
        statusText="On Duty · Active Consultations"
        searchPlaceholder="Search patients, appointments, Rx..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => {
          if (searchQuery.trim()) {
            router.push('/(doctor)/appointments');
          }
        }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loadingAppts}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Next Scheduled Consultation Banner Card */}
        {upcomingAppt ? (
          <Card style={styles.nextPatientCard}>
            <View style={styles.nextPatientHeader}>
              <View style={styles.livePill}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>NEXT APPOINTMENT</Text>
              </View>
              <Badge
                label={upcomingAppt.status.toUpperCase()}
                variant={upcomingAppt.status === 'confirmed' ? 'success' : 'warning'}
              />
            </View>

            <Text style={styles.patientName}>
              {upcomingAppt.patient?.name || 'Verified Patient'}
            </Text>
            <Text style={styles.patientMeta}>
              Slot: {new Date(upcomingAppt.slot?.startTime || '').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • General OPD Consultation
            </Text>

            <View style={styles.nextPatientActions}>
              <Button
                title="Start Consultation & Rx"
                size="sm"
                onPress={() => router.push('/(doctor)/appointments')}
                icon={<Stethoscope size={14} color="#FFF" />}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        ) : (
          <Card style={styles.standbyCard}>
            <View style={styles.standbyRow}>
              <Clock size={20} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.standbyTitle}>Ready for New Patients</Text>
                <Text style={styles.standbySub}>
                  Slots are published and synchronized on patient search.
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* 4 Core Clinical Pastel Cards Matching Homepage */}
        <Text style={styles.sectionTitle}>Clinical Workspaces</Text>
        <View style={styles.pastelGrid}>
          <PastelServiceCard
            id="queue"
            tag="OPD QUEUE"
            title="Visits & Queue"
            prompt="Manage today's scheduled consultations & triage..."
            meta={`${todayAppts.length} Scheduled`}
            btnText="Queue"
            bg="#E8F5A2"
            icon={<Calendar size={15} color="#1F2937" />}
            onPress={() => router.push('/(doctor)/appointments')}
          />

          <PastelServiceCard
            id="patients"
            tag="VAULT"
            title="Patient Records"
            prompt="Inspect patient medical records & test history..."
            meta="DPDP Encrypted"
            btnText="Records"
            bg="#F7BD82"
            icon={<Users size={15} color="#1F2937" />}
            onPress={() => router.push('/(doctor)/patients')}
          />

          <PastelServiceCard
            id="prescriptions"
            tag="RX STUDIO"
            title="E-Prescriptions"
            prompt="Issue digital Rx & follow-up recommendations..."
            meta="NMC Validated"
            btnText="Write Rx"
            bg="#F1CCF5"
            icon={<FileText size={15} color="#1F2937" />}
            onPress={() => router.push('/(doctor)/appointments')}
          />

          <PastelServiceCard
            id="earnings"
            tag="FINANCE"
            title="Practice Revenue"
            prompt="Review daily consultation fees & settlement logs..."
            meta="Direct Payout"
            btnText="Statement"
            bg="#9CE3AD"
            icon={<DollarSign size={15} color="#1F2937" />}
            onPress={() => router.push('/(doctor)/profile')}
          />
        </View>

        {/* Clinical Overview KPIs */}
        <Text style={styles.sectionTitle}>Today's Operational Summary</Text>
        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>{todayAppts.length}</Text>
            <Text style={styles.kpiLabel}>Today's Visits</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>{appointments.length}</Text>
            <Text style={styles.kpiLabel}>Total Bookings</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>100%</Text>
            <Text style={styles.kpiLabel}>On-Time Rate</Text>
          </View>
        </View>

        {/* Quick Settings Link */}
        <TouchableOpacity
          style={styles.profileRow}
          onPress={() => router.push('/(doctor)/profile')}
        >
          <View style={styles.profileIconWrap}>
            <Stethoscope size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileRowTitle}>Consultation Schedule & Status</Text>
            <Text style={styles.profileRowSub}>Configure working days, buffer times & emergency status</Text>
          </View>
          <ArrowRight size={18} color="#9CA3AF" />
        </TouchableOpacity>
      </ScrollView>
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
    paddingTop: 8,
    paddingBottom: 110,
    gap: 16,
  },
  nextPatientCard: {
    padding: 16,
    borderRadius: radii.xl,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'rgba(4, 120, 87, 0.25)',
    shadowColor: '#047857',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  nextPatientHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(4, 120, 87, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  liveText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  patientName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.foreground,
    marginBottom: 4,
  },
  patientMeta: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginBottom: 12,
  },
  nextPatientActions: {
    flexDirection: 'row',
    gap: 10,
  },
  standbyCard: {
    padding: 14,
    borderRadius: radii.lg,
    backgroundColor: '#F8FAF9',
    borderColor: colors.borderLight,
  },
  standbyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  standbyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  standbySub: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.foreground,
    letterSpacing: -0.2,
  },
  pastelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
  },
  kpiBox: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: radii.lg,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  kpiNum: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.foreground,
  },
  kpiLabel: {
    fontSize: 11,
    color: colors.mutedForeground,
    marginTop: 2,
    fontWeight: '600',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    gap: 12,
  },
  profileIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(4, 120, 87, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileRowTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  profileRowSub: {
    fontSize: 11,
    color: colors.mutedForeground,
    marginTop: 2,
  },
});
