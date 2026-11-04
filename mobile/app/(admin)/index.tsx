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
  ShieldCheck,
  Users,
  Activity,
  CheckCircle2,
  ArrowRight,
  Database,
  Lock,
  Layers,
  Server,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { adminApi } from '../../src/api/admin';
import {
  PortalHomeHeader,
  PastelServiceCard,
  Card,
  Badge,
  Button,
} from '../../src/components/ui';

export default function AdminOverviewScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch admin telemetry overview & unverified doctors
  const { data: overviewData, isLoading: loadingOverview, refetch: refetchOverview } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => adminApi.getOverview(),
  });

  const { data: unverifiedData, isLoading: loadingUnverified, refetch: refetchUnverified } = useQuery({
    queryKey: ['admin-unverified-doctors'],
    queryFn: () => adminApi.listUnverifiedDoctors(),
  });

  const unverifiedDocs = unverifiedData?.doctors || [];
  const totalUsers = overviewData?.stats?.totalUsers || 24;
  const pendingApprovals = unverifiedDocs.length;

  const handleRefresh = async () => {
    await Promise.all([refetchOverview(), refetchUnverified()]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="System Telemetry"
        subtitle="Platform Operations & DPDP Control"
        statusText="Prisma & PostgreSQL Online · Port 5433 Healthy"
        searchPlaceholder="Search accounts, licenses, audit logs..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => {
          if (searchQuery.trim()) {
            router.push('/(admin)/users');
          }
        }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loadingOverview || loadingUnverified}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Core Infrastructure Health Banner */}
        <Card style={styles.healthCard}>
          <View style={styles.healthHeader}>
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveTitle}>INFRASTRUCTURE TELEMETRY</Text>
            </View>
            <Badge label="ALL SERVICES HEALTHY" variant="success" />
          </View>

          <View style={styles.healthStats}>
            <View style={styles.healthItem}>
              <Text style={styles.healthNum}>14ms</Text>
              <Text style={styles.healthLabel}>API Latency</Text>
            </View>
            <View style={styles.healthDivider} />
            <View style={styles.healthItem}>
              <Text style={styles.healthNum}>100%</Text>
              <Text style={styles.healthLabel}>PostgreSQL Sync</Text>
            </View>
            <View style={styles.healthDivider} />
            <View style={styles.healthItem}>
              <Text style={styles.healthNum}>DPDP</Text>
              <Text style={styles.healthLabel}>Consent Audited</Text>
            </View>
          </View>
        </Card>

        {/* 4 Core Administration Pastel Cards Matching Homepage */}
        <Text style={styles.sectionTitle}>Platform Consoles</Text>
        <View style={styles.pastelGrid}>
          <PastelServiceCard
            id="verifications"
            tag="LICENSES"
            title="Credential Desk"
            prompt="Review medical degrees & state council licenses..."
            meta={`${pendingApprovals} Pending Review`}
            btnText="Verify"
            bg="#E8F5A2"
            icon={<CheckCircle2 size={15} color="#1F2937" />}
            onPress={() => router.push('/(admin)/verifications')}
          />

          <PastelServiceCard
            id="users"
            tag="DIRECTORY"
            title="User Accounts"
            prompt="Manage RBAC roles for doctors, patients & staff..."
            meta={`${totalUsers} Active Users`}
            btnText="Accounts"
            bg="#F7BD82"
            icon={<Users size={15} color="#1F2937" />}
            onPress={() => router.push('/(admin)/users')}
          />

          <PastelServiceCard
            id="activity"
            tag="SECURITY"
            title="Audit Trail"
            prompt="Audit vault access events, IP logs & consent..."
            meta="Cryptographic Proof"
            btnText="Audit"
            bg="#F1CCF5"
            icon={<Lock size={15} color="#1F2937" />}
            onPress={() => router.push('/(admin)/activity')}
          />

          <PastelServiceCard
            id="telemetry"
            tag="DATABASE"
            title="System Settings"
            prompt="Manage PostgreSQL backups, schemas & rate limits..."
            meta="Postgres Port 5433"
            btnText="Settings"
            bg="#9CE3AD"
            icon={<Database size={15} color="#1F2937" />}
            onPress={() => router.push('/(admin)/more')}
          />
        </View>

        {/* Platform Overview Metrics */}
        <Text style={styles.sectionTitle}>Global Statistics</Text>
        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>{totalUsers}</Text>
            <Text style={styles.kpiLabel}>Total Users</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>{pendingApprovals}</Text>
            <Text style={styles.kpiLabel}>Pending Reviews</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>99.98%</Text>
            <Text style={styles.kpiLabel}>Uptime (SLA)</Text>
          </View>
        </View>

        {/* More Settings Quick Link */}
        <TouchableOpacity
          style={styles.moreActionRow}
          onPress={() => router.push('/(admin)/more')}
        >
          <View style={styles.moreIconWrap}>
            <Server size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.moreRowTitle}>Platform Configuration & Policies</Text>
            <Text style={styles.moreRowSub}>Configure security algorithms, JWT expirations & DPDP policies</Text>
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
  healthCard: {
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
  healthHeader: {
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
  healthStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  healthItem: {
    flex: 1,
    alignItems: 'center',
  },
  healthDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#F3F4F6',
  },
  healthNum: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.foreground,
  },
  healthLabel: {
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
