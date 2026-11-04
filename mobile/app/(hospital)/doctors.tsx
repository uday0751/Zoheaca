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
import { useQuery } from '@tanstack/react-query';
import { Stethoscope, Award, Calendar, CheckCircle2, Phone, Mail } from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { hospitalApi } from '../../src/api/hospital';
import { PortalHomeHeader, Card, Badge, Button, EmptyState } from '../../src/components/ui';

export default function HospitalDoctorsScreen() {
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['hospital-doctors-list'],
    queryFn: () => hospitalApi.listDoctors(),
  });

  const doctors = data?.doctors || [];

  const filtered = doctors.filter((doc: any) =>
    !searchQuery.trim() ||
    doc.user?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.specialty?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="Clinicians & Roster"
        subtitle="Medical staff, specialists & duty shifts"
        searchPlaceholder="Search doctors, specialties..."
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
            title="No Clinicians Found"
            description="Affiliated doctors, specialists, and visiting physicians will appear here."
            icon={<Stethoscope size={36} color={colors.primary} />}
          />
        ) : (
          filtered.map((doc: any) => (
            <Card key={doc.id} style={styles.doctorCard}>
              <View style={styles.doctorRow}>
                <View style={styles.avatarWrap}>
                  <Text style={styles.avatarLetter}>
                    {doc.user?.name?.charAt(0) || 'D'}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.doctorTitleRow}>
                    <Text style={styles.doctorName}>Dr. {doc.user?.name}</Text>
                    <Badge label="ON DUTY" variant="success" />
                  </View>
                  <Text style={styles.specialtyText}>
                    {doc.specialty || 'General Physician'} • {doc.experienceYears ? `${doc.experienceYears} yrs exp` : 'Consultant'}
                  </Text>
                </View>
              </View>

              <View style={styles.footerRow}>
                <View style={styles.feeWrap}>
                  <Text style={styles.feeLabel}>OPD Fee:</Text>
                  <Text style={styles.feeVal}>₹{doc.consultationFee || 500}</Text>
                </View>

                <Button
                  title="Manage Shifts"
                  size="sm"
                  variant="outline"
                  onPress={() => {}}
                  icon={<Calendar size={13} color={colors.primary} />}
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
  doctorCard: {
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
  doctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1CCF5', // Soft Lilac pastel matching homepage
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F2937',
  },
  doctorTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  specialtyText: {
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
  feeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  feeLabel: {
    fontSize: 12,
    color: colors.mutedForeground,
  },
  feeVal: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.foreground,
  },
});
