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
import { Users2, Clock, CheckCircle2, UserCheck, Stethoscope, ArrowRight } from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { hospitalApi } from '../../src/api/hospital';
import { PortalHomeHeader, Card, Badge, Button, EmptyState } from '../../src/components/ui';

export default function HospitalReceptionScreen() {
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['hospital-reception-queue'],
    queryFn: () => hospitalApi.listAppointments(),
  });

  const appointments = data?.appointments || [];

  const filtered = appointments.filter((a: any) =>
    !searchQuery.trim() ||
    a.patient?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="Reception & OPD Queue"
        subtitle="Live token desk & patient check-in"
        searchPlaceholder="Search tokens, patient names..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="OPD Queue Cleared"
            description="Patients presenting at the reception front-desk will appear here with dynamic wait times."
            icon={<Users2 size={36} color={colors.primary} />}
          />
        ) : (
          filtered.map((appt: any, idx: number) => {
            const timeStr = appt.slot?.startTime
              ? new Date(appt.slot.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : '--:--';

            return (
              <Card key={appt.id} style={styles.tokenCard}>
                <View style={styles.tokenHeader}>
                  <View style={styles.tokenBadge}>
                    <Text style={styles.tokenText}>TOKEN #{idx + 1}</Text>
                  </View>
                  <Badge
                    label={appt.status.toUpperCase()}
                    variant={appt.status === 'confirmed' ? 'success' : 'neutral'}
                  />
                </View>

                <View style={styles.patientRow}>
                  <View style={styles.avatarWrap}>
                    <Text style={styles.avatarLetter}>
                      {appt.patient?.name?.charAt(0) || 'P'}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.patientName}>{appt.patient?.name || 'Verified Patient'}</Text>
                    <Text style={styles.patientSub}>Slot: {timeStr} • General Consultation</Text>
                  </View>
                </View>

                <View style={styles.actionsRow}>
                  <Button
                    title="Check-In Patient"
                    size="sm"
                    variant="primary"
                    onPress={() => {}}
                    icon={<UserCheck size={14} color="#FFF" />}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Assign Doctor"
                    size="sm"
                    variant="outline"
                    onPress={() => {}}
                    icon={<Stethoscope size={14} color={colors.primary} />}
                    style={{ flex: 1 }}
                  />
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
  content: {
    padding: 20,
    paddingBottom: 110,
    gap: 14,
  },
  tokenCard: {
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
  tokenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tokenBadge: {
    backgroundColor: '#E8F5A2', // Lemon-lime pastel
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.md,
  },
  tokenText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1F2937',
    letterSpacing: 0.5,
  },
  patientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.foreground,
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
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
});
