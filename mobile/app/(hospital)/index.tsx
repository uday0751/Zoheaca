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
  BedDouble,
  Calendar,
  Users,
  Stethoscope,
  ArrowRight,
  ShieldCheck,
  Building,
  Activity,
  UserCheck,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { hospitalApi } from '../../src/api/hospital';
import {
  PortalHomeHeader,
  PastelServiceCard,
  Card,
  Badge,
  Button,
} from '../../src/components/ui';

export default function HospitalDashboardScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch hospital doctors and appointments
  const { data: doctorsData, isLoading: loadingDoctors, refetch: refetchDocs } = useQuery({
    queryKey: ['hospital-doctors'],
    queryFn: () => hospitalApi.listDoctors(),
  });

  const { data: appointmentsData, isLoading: loadingAppts, refetch: refetchAppts } = useQuery({
    queryKey: ['hospital-appointments'],
    queryFn: () => hospitalApi.listAppointments(),
  });

  const doctorsList = doctorsData?.doctors || [];
  const appointmentsList = appointmentsData?.appointments || [];

  const handleRefresh = async () => {
    await Promise.all([refetchDocs(), refetchAppts()]);
  };

  const facilityName = user?.name ? user.name.split(' ')[0] : 'Hospital';

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title={`Hey, ${facilityName}`}
        subtitle="Facility Operations Command"
        statusText="24/7 Facility Active · Bed Allocation Online"
        searchPlaceholder="Search triage, beds, clinicians..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => {
          if (searchQuery.trim()) {
            router.push('/(hospital)/reception');
          }
        }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loadingDoctors || loadingAppts}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Live Facility Capacity Alert Card */}
        <Card style={styles.capacityCard}>
          <View style={styles.capacityHeader}>
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveTitle}>BED OCCUPANCY MATRIX</Text>
            </View>
            <Badge label="OPTIMAL CAPACITY" variant="success" />
          </View>

          <View style={styles.capacityStats}>
            <View style={styles.capacityItem}>
              <Text style={styles.capacityNum}>42 / 50</Text>
              <Text style={styles.capacityLabel}>General Beds</Text>
            </View>
            <View style={styles.capacityDivider} />
            <View style={styles.capacityItem}>
              <Text style={styles.capacityNum}>8 / 10</Text>
              <Text style={styles.capacityLabel}>ICU / Critical</Text>
            </View>
            <View style={styles.capacityDivider} />
            <View style={styles.capacityItem}>
              <Text style={styles.capacityNum}>14 / 15</Text>
              <Text style={styles.capacityLabel}>Private Suites</Text>
            </View>
          </View>
        </Card>

        {/* 4 Core Facility Pastel Cards Matching Homepage */}
        <Text style={styles.sectionTitle}>Hospital Departments</Text>
        <View style={styles.pastelGrid}>
          <PastelServiceCard
            id="reception"
            tag="OPD TRIAGE"
            title="Live Reception"
            prompt="Manage patient queue, token issuance & check-ins..."
            meta={`${appointmentsList.length} In Queue`}
            btnText="Triage"
            bg="#E8F5A2"
            icon={<Users size={15} color="#1F2937" />}
            onPress={() => router.push('/(hospital)/reception')}
          />

          <PastelServiceCard
            id="admissions"
            tag="INPATIENT"
            title="Bed Allocations"
            prompt="Admissions intake, ward transfers & discharges..."
            meta="84% Occupancy"
            btnText="Wards"
            bg="#F7BD82"
            icon={<BedDouble size={15} color="#1F2937" />}
            onPress={() => router.push('/(hospital)/beds')}
          />

          <PastelServiceCard
            id="doctors"
            tag="CLINICIANS"
            title="Medical Staff"
            prompt="Review roster, duty shifts & on-call specialists..."
            meta={`${doctorsList.length} Active MDs`}
            btnText="Roster"
            bg="#F1CCF5"
            icon={<Stethoscope size={15} color="#1F2937" />}
            onPress={() => router.push('/(hospital)/doctors')}
          />

          <PastelServiceCard
            id="billing"
            tag="FINANCE"
            title="Hospital Billing"
            prompt="Invoices, patient settlements, receipts & ledger..."
            meta="Live Ledger"
            btnText="Billing"
            bg="#9CE3AD"
            icon={<Activity size={15} color="#1F2937" />}
            onPress={() => router.push('/(hospital)/billing')}
          />
        </View>

        {/* Operational Highlights */}
        <Text style={styles.sectionTitle}>Facility Summary</Text>
        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>{doctorsList.length || 8}</Text>
            <Text style={styles.kpiLabel}>On-Duty Doctors</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>{appointmentsList.length || 18}</Text>
            <Text style={styles.kpiLabel}>Today's Patients</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>99.4%</Text>
            <Text style={styles.kpiLabel}>Cleanliness Score</Text>
          </View>
        </View>

        {/* Roster Quick Link */}
        <TouchableOpacity
          style={styles.moreActionRow}
          onPress={() => router.push('/(hospital)/more')}
        >
          <View style={styles.moreIconWrap}>
            <Building size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.moreRowTitle}>All Facility Modules</Text>
            <Text style={styles.moreRowSub}>Access Pathology labs, Radiology, Blood Bank and Ambulance fleet</Text>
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
  capacityCard: {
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
  capacityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  liveIndicator: {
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
  liveTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  capacityStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  capacityItem: {
    flex: 1,
    alignItems: 'center',
  },
  capacityDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#F3F4F6',
  },
  capacityNum: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.foreground,
  },
  capacityLabel: {
    fontSize: 11,
    color: colors.mutedForeground,
    marginTop: 2,
    fontWeight: '500',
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
  moreActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    gap: 12,
  },
  moreIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(4, 120, 87, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  moreRowTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  moreRowSub: {
    fontSize: 11,
    color: colors.mutedForeground,
    marginTop: 2,
  },
});
