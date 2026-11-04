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
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ShieldAlert, Award, Stethoscope, Building, FileCheck } from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { adminApi } from '../../src/api/admin';
import { PortalHomeHeader, Card, Badge, Button, EmptyState } from '../../src/components/ui';

export default function AdminVerificationsScreen() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'doctors' | 'hospitals'>('doctors');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-unverified-doctors-list'],
    queryFn: () => adminApi.listUnverifiedDoctors(),
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) => adminApi.verifyDoctor(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-unverified-doctors-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-unverified-doctors'] });
    },
  });

  const doctors = data?.doctors || [];

  const filtered = doctors.filter((doc: any) =>
    !searchQuery.trim() ||
    doc.user?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.specialty?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.licenseNumber?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const TABS = [
    { key: 'doctors', label: `Doctors (${doctors.length})` },
    { key: 'hospitals', label: 'Clinics & Facilities (0)' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="Credential Approvals"
        subtitle="Medical license & clinical practice verification"
        searchPlaceholder="Search license number, doctor..."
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
            title="All Verifications Cleared"
            description="Newly registered physicians requesting credential review will appear here."
            icon={<CheckCircle2 size={36} color={colors.primary} />}
          />
        ) : (
          filtered.map((doc: any) => (
            <Card key={doc.id} style={styles.verifyCard}>
              <View style={styles.cardHeader}>
                <View style={styles.licenseBadge}>
                  <Award size={12} color="#1F2937" />
                  <Text style={styles.licenseText}>LICENSE: {doc.licenseNumber || 'PENDING'}</Text>
                </View>
                <Badge label="REVIEW NEEDED" variant="warning" />
              </View>

              <View style={styles.doctorRow}>
                <View style={styles.avatarWrap}>
                  <Stethoscope size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.doctorName}>Dr. {doc.user?.name || 'Practitioner'}</Text>
                  <Text style={styles.doctorMeta}>
                    {doc.specialty || 'General Medicine'} • {doc.user?.email}
                  </Text>
                </View>
              </View>

              <View style={styles.actionsRow}>
                <Button
                  title="Approve Credentials"
                  size="sm"
                  variant="primary"
                  loading={verifyMutation.isPending}
                  onPress={() => verifyMutation.mutate(doc.id)}
                  icon={<FileCheck size={14} color="#FFF" />}
                  style={{ flex: 1.2 }}
                />
                <Button
                  title="Reject"
                  size="sm"
                  variant="outline"
                  onPress={() => {}}
                  style={{ flex: 0.8 }}
                  textStyle={{ color: colors.destructive }}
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
  verifyCard: {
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
  licenseBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E8F5A2', // Lemon-lime pastel
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.md,
  },
  licenseText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1F2937',
    letterSpacing: 0.5,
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
    backgroundColor: 'rgba(4, 120, 87, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  doctorMeta: {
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
