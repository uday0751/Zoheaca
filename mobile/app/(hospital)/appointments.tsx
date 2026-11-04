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
import { Calendar, Clock, User, Check, XCircle, Stethoscope } from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { hospitalApi } from '../../src/api/hospital';
import { PortalHomeHeader, Card, Badge, Button, EmptyState } from '../../src/components/ui';

export default function HospitalAppointmentsScreen() {
  const [activeTab, setActiveTab] = useState<'pending' | 'confirmed' | 'all'>('pending');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['hospital-triage-appointments'],
    queryFn: () => hospitalApi.listAppointments(),
  });

  const appointments = data?.appointments || [];

  const filtered = appointments.filter((appt: any) => {
    const matchesSearch =
      !searchQuery.trim() ||
      appt.patient?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      appt.id.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (activeTab === 'pending') return appt.status === 'pending';
    if (activeTab === 'confirmed') return appt.status === 'confirmed';
    return true;
  });

  const TABS = [
    { key: 'pending', label: 'Pending Review' },
    { key: 'confirmed', label: 'Confirmed Visits' },
    { key: 'all', label: 'All Triage' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="Triage & Admissions"
        subtitle="Inbound appointments & bed booking intake"
        searchPlaceholder="Search triage, patients, ID..."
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
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No Inbound Requests"
            description="Patient booking requests for this hospital will appear here for triage approval."
            icon={<Calendar size={36} color={colors.primary} />}
          />
        ) : (
          filtered.map((appt: any) => {
            const timeStr = appt.slot?.startTime
              ? new Date(appt.slot.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : '--:--';
            const dateStr = appt.slot?.startTime
              ? new Date(appt.slot.startTime).toLocaleDateString([], { month: 'short', day: 'numeric' })
              : '';

            return (
              <Card key={appt.id} style={styles.apptCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.timeWrap}>
                    <Clock size={13} color={colors.primary} />
                    <Text style={styles.timeText}>{dateStr} • {timeStr}</Text>
                  </View>
                  <Badge
                    label={appt.status.toUpperCase()}
                    variant={appt.status === 'confirmed' ? 'success' : 'warning'}
                  />
                </View>

                <View style={styles.patientRow}>
                  <View style={styles.avatarWrap}>
                    <User size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.patientName}>{appt.patient?.name || 'Verified Patient'}</Text>
                    <Text style={styles.patientSub}>Specialty OPD Consultation • Ref #{appt.id.slice(0, 6)}</Text>
                  </View>
                </View>

                {appt.status === 'pending' && (
                  <View style={styles.actionRow}>
                    <Button
                      title="Accept"
                      size="sm"
                      variant="primary"
                      onPress={() => {}}
                      icon={<Check size={14} color="#FFF" />}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title="Decline"
                      size="sm"
                      variant="outline"
                      onPress={() => {}}
                      icon={<XCircle size={14} color={colors.destructive} />}
                      style={{ flex: 1 }}
                      textStyle={{ color: colors.destructive }}
                    />
                  </View>
                )}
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
  apptCard: {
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
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(4, 120, 87, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.md,
  },
  timeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  patientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(4, 120, 87, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  patientName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  patientSub: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
});
