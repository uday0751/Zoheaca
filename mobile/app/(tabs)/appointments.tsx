import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, MapPin, ChevronRight, Stethoscope } from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { colors, radii } from '../../src/theme/colors';
import { appointmentsApi } from '../../src/api/appointments';
import { useAuthStore } from '../../src/store/authStore';
import { Appointment } from '../../src/types';

export default function AppointmentsScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['my-appointments'],
    queryFn: () => appointmentsApi.listMyAppointments(),
    enabled: isAuthenticated,
  });

  const appointments: Appointment[] = data?.appointments || [];

  const upcomingList = appointments.filter(
    (apt) => apt.status === 'confirmed' || apt.status === 'pending' || apt.status === 'assigned',
  );

  const pastList = appointments.filter(
    (apt) => apt.status === 'completed' || apt.status === 'cancelled' || apt.status === 'rejected' || apt.status === 'no_show',
  );

  const currentList = activeTab === 'upcoming' ? upcomingList : pastList;

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header title="My Appointments" subtitle="Manage visits, invoices & prescriptions" showNotification={false} />

      {/* Tabs Switcher */}
      <View style={styles.tabsHeader}>
        <TouchableOpacity
          onPress={() => setActiveTab('upcoming')}
          style={[styles.tabButton, activeTab === 'upcoming' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabText, activeTab === 'upcoming' && styles.tabTextActive]}>
            Upcoming ({upcomingList.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('past')}
          style={[styles.tabButton, activeTab === 'past' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabText, activeTab === 'past' && styles.tabTextActive]}>
            Past Visits ({pastList.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {!isAuthenticated ? (
          <EmptyState
            icon={<Stethoscope size={36} color={colors.mutedForeground} />}
            title="Sign in to view visits"
            description="Your clinical consultations and booking history are securely tied to your patient account."
            actionTitle="Sign In"
            onAction={() => router.push('/(auth)/login')}
          />
        ) : isLoading ? (
          <View style={{ gap: 14 }}>
            <Skeleton height={140} borderRadius={radii.lg} />
            <Skeleton height={140} borderRadius={radii.lg} />
          </View>
        ) : currentList.length === 0 ? (
          <EmptyState
            icon={<Calendar size={36} color={colors.mutedForeground} />}
            title={activeTab === 'upcoming' ? 'No upcoming consultations' : 'No past appointment history'}
            description={
              activeTab === 'upcoming'
                ? 'Book an appointment with top specialists across India in seconds.'
                : 'Completed consultations and clinical notes will appear here.'
            }
            actionTitle="Find Doctors"
            onAction={() => router.push('/(tabs)/doctors')}
          />
        ) : (
          currentList.map((apt) => (
            <TouchableOpacity
              key={apt.id}
              activeOpacity={0.8}
              onPress={() =>
                router.push({
                  pathname: '/appointment/[id]',
                  params: { id: apt.id },
                })
              }
            >
              <Card style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.doctorName}>
                      {apt.doctor?.name || 'Assigned Specialist'}
                    </Text>
                    <Text style={styles.specialty}>
                      {apt.organization?.name || 'Zoheaca Healthcare Facility'}
                    </Text>
                  </View>
                  <Badge
                    label={apt.status}
                    variant={
                      apt.status === 'confirmed'
                        ? 'success'
                        : apt.status === 'completed'
                        ? 'info'
                        : apt.status === 'cancelled'
                        ? 'destructive'
                        : 'warning'
                    }
                  />
                </View>

                <View style={styles.detailsBox}>
                  <View style={styles.detailRow}>
                    <Calendar size={14} color={colors.primary} />
                    <Text style={styles.detailText}>{apt.date}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Clock size={14} color={colors.primary} />
                    <Text style={styles.detailText}>{apt.timeSlot}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <MapPin size={14} color={colors.primary} />
                    <Text style={styles.detailText}>
                      {apt.type ? apt.type.toUpperCase() : 'CLINIC'}
                    </Text>
                  </View>
                </View>

                <View style={styles.footerRow}>
                  <Text style={styles.viewDetailText}>View Details & Invoice</Text>
                  <ChevronRight size={16} color={colors.primary} />
                </View>
              </Card>
            </TouchableOpacity>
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
  tabsHeader: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: 10,
  },
  tabButton: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
  },
  tabButtonActive: {
    backgroundColor: colors.primaryLight,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.mutedForeground,
  },
  tabTextActive: {
    color: colors.primary,
  },
  listContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  card: {
    padding: 16,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  specialty: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '500',
    marginTop: 2,
  },
  detailsBox: {
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: radii.md,
    gap: 8,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 13,
    color: colors.foreground,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 8,
  },
  viewDetailText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
});
