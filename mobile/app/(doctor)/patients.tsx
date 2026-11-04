import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Users, FileText, Calendar, ArrowRight, ShieldCheck, Heart } from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { doctorsApi } from '../../src/api/doctors';
import { appointmentsApi } from '../../src/api/appointments';
import { PortalHomeHeader, Card, Badge, Button, EmptyState } from '../../src/components/ui';

export default function DoctorPatientsScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch appointments to extract real active patient roster
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['doctor-patients-registry'],
    queryFn: () => appointmentsApi.listMyAppointments(),
  });

  const appointments = data?.appointments || [];

  // Extract unique patients from appointments
  const patientMap = new Map();
  appointments.forEach((a) => {
    if (a.patient && !patientMap.has(a.patientId)) {
      patientMap.set(a.patientId, {
        id: a.patientId,
        name: a.patient.name,
        email: a.patient.email,
        phone: a.patient.phone,
        lastVisit: a.slot?.startTime,
        totalVisits: appointments.filter((x) => x.patientId === a.patientId).length,
      });
    }
  });

  const patients = Array.from(patientMap.values());

  const filtered = patients.filter((p) =>
    !searchQuery.trim() ||
    p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="Patient Directory"
        subtitle="Clinical roster & encrypted health records"
        searchPlaceholder="Search patients by name, email..."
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
            title="No Consulted Patients Yet"
            description="Patients who book or complete appointments with you will appear in your clinical directory."
            icon={<Users size={36} color={colors.primary} />}
          />
        ) : (
          filtered.map((patient) => (
            <Card key={patient.id} style={styles.patientCard}>
              <View style={styles.patientRow}>
                <View style={styles.avatarWrap}>
                  <Text style={styles.avatarText}>
                    {patient.name?.charAt(0)?.toUpperCase() || 'P'}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.nameHeader}>
                    <Text style={styles.patientName}>{patient.name}</Text>
                    <Badge label="ACTIVE" variant="primary" />
                  </View>
                  <Text style={styles.patientMeta}>
                    {patient.email || 'No email provided'} • {patient.phone || 'DPDP Private'}
                  </Text>
                </View>
              </View>

              <View style={styles.footerRow}>
                <View style={styles.visitsBadge}>
                  <Calendar size={12} color={colors.primary} />
                  <Text style={styles.visitsText}>{patient.totalVisits} Consultation(s)</Text>
                </View>

                <Button
                  title="View Records"
                  variant="outline"
                  size="sm"
                  onPress={() => router.push('/(doctor)/appointments')}
                  icon={<FileText size={12} color={colors.primary} />}
                />
              </View>
            </Card>
          ))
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
  patientCard: {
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
  patientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E8F5A2', // Lemon-lime pastel
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F2937',
  },
  nameHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  patientMeta: {
    fontSize: 12,
    color: colors.mutedForeground,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
  visitsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(4, 120, 87, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.md,
  },
  visitsText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
});
