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
import { useQuery } from '@tanstack/react-query';
import { Activity, ShieldAlert, Lock, CheckCircle2, AlertTriangle, Clock } from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { adminApi } from '../../src/api/admin';
import { PortalHomeHeader, Card, Badge, Button, EmptyState } from '../../src/components/ui';

export default function AdminActivityScreen() {
  const [activeTab, setActiveTab] = useState<'security' | 'audit'>('security');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: secData, isLoading: loadingSec, refetch: refetchSec } = useQuery({
    queryKey: ['admin-security-events-list'],
    queryFn: () => adminApi.listSecurityEvents(),
  });

  const { data: auditData, isLoading: loadingAudit, refetch: refetchAudit } = useQuery({
    queryKey: ['admin-audit-logs-list'],
    queryFn: () => adminApi.listAuditLogs(),
  });

  const secEvents = secData?.events || [];
  const auditLogs = auditData?.logs || [];

  const items = activeTab === 'security' ? secEvents : auditLogs;

  const filtered = items.filter((item: any) =>
    !searchQuery.trim() ||
    item.action?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.type?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.userId?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const TABS = [
    { key: 'security', label: `Security Incidents (${secEvents.length})` },
    { key: 'audit', label: `Audit Trail (${auditLogs.length})` },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="Security & Audit Trail"
        subtitle="Immutable event logs & cryptographic compliance"
        searchPlaceholder="Search audit events, actions, actors..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Homepage-style Category Pills */}
      <View style={styles.pillsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
          {TABS.map((t) => {
            const isSelected = activeTab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                onPress={() => setActiveTab(t.key as any)}
                style={[styles.pill, isSelected && styles.pillActive]}
              >
                <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loadingSec || loadingAudit}
            onRefresh={async () => {
              await Promise.all([refetchSec(), refetchAudit()]);
            }}
            tintColor={colors.primary}
          />
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="Telemetry Stream Clear"
            description="No suspicious activities or policy infractions recorded in this timeframe."
            icon={<CheckCircle2 size={36} color={colors.primary} />}
          />
        ) : (
          filtered.map((item: any, idx: number) => {
            const title = item.action || item.type || 'Platform Event';
            const timestamp = item.createdAt
              ? new Date(item.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
              : 'Recent';

            return (
              <Card key={item.id || idx} style={styles.logCard}>
                <View style={styles.logHeader}>
                  <View style={styles.timeWrap}>
                    <Clock size={12} color={colors.primary} />
                    <Text style={styles.timeText}>{timestamp}</Text>
                  </View>
                  <Badge
                    label={item.severity?.toUpperCase() || (activeTab === 'security' ? 'ALERT' : 'AUDIT')}
                    variant={item.severity === 'high' ? 'destructive' : 'info'}
                  />
                </View>

                <View style={styles.logContent}>
                  <Text style={styles.logTitle}>{title}</Text>
                  <Text style={styles.logDetails}>
                    Actor: {item.user?.email || item.userId || 'System Daemon'} • IP: {item.ipAddress || 'Internal Microservice'}
                  </Text>
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  pillsContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    paddingBottom: 10,
  },
  pillsRow: {
    paddingHorizontal: 20,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pillActive: {
    backgroundColor: colors.brandDark,
    borderColor: colors.brandDark,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  content: {
    padding: 20,
    paddingBottom: 110,
    gap: 14,
  },
  logCard: {
    padding: 16,
    borderRadius: radii.xl,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    gap: 10,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  timeText: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  logContent: {
    gap: 4,
  },
  logTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  logDetails: {
    fontSize: 12,
    color: colors.mutedForeground,
  },
});
