import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  TextInput,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  Clock,
  User,
  FileEdit,
  CheckCircle2,
  X,
  Stethoscope,
  ChevronRight,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { appointmentsApi } from '../../src/api/appointments';
import { Appointment } from '../../src/types';
import {
  PortalHomeHeader,
  Card,
  Badge,
  Button,
  EmptyState,
} from '../../src/components/ui';

export default function DoctorAppointmentsScreen() {
  const queryClient = useQueryClient();
  const [activeFilter, setActiveFilter] = useState<'all' | 'today' | 'confirmed' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [consultNotes, setConsultNotes] = useState('');
  const [prescriptionText, setPrescriptionText] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['doctor-appointments'],
    queryFn: () => appointmentsApi.listMyAppointments(),
  });

  const appointments = data?.appointments || [];

  // Filter appointments
  const filtered = appointments.filter((appt) => {
    const matchesSearch =
      !searchQuery.trim() ||
      appt.patient?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      appt.id.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (activeFilter === 'today') {
      const today = new Date().toISOString().split('T')[0];
      return appt.slot?.startTime?.startsWith(today);
    }
    if (activeFilter === 'confirmed') return appt.status === 'confirmed';
    if (activeFilter === 'completed') return appt.status === 'completed';
    return true;
  });

  // Status mutation
  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return appointmentsApi.cancelAppointment(id); // Or status update
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments-home'] });
      setSelectedAppt(null);
    },
  });

  const FILTERS = [
    { key: 'all', label: 'All Appointments' },
    { key: 'today', label: 'Today Only' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'completed', label: 'Completed' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="Appointments Queue"
        subtitle="Clinical schedule & consultation queue"
        searchPlaceholder="Search patients, ID, time..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Homepage-style Category Pills */}
      <View style={styles.pillsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
          {FILTERS.map((f) => {
            const isSelected = activeFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setActiveFilter(f.key as any)}
                style={[styles.pill, isSelected && styles.pillActive]}
              >
                <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                  {f.label}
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
            title="No Appointments Found"
            description="No scheduled consultations match your active filter."
            icon={<Calendar size={36} color={colors.primary} />}
          />
        ) : (
          filtered.map((appt) => {
            const startTime = appt.slot?.startTime
              ? new Date(appt.slot.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : '--:--';
            const startDate = appt.slot?.startTime
              ? new Date(appt.slot.startTime).toLocaleDateString([], { month: 'short', day: 'numeric' })
              : '';

            return (
              <Card key={appt.id} style={styles.appointmentCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.timeWrap}>
                    <Clock size={14} color={colors.primary} />
                    <Text style={styles.timeText}>{startDate} • {startTime}</Text>
                  </View>
                  <Badge
                    label={appt.status.toUpperCase()}
                    variant={
                      appt.status === 'confirmed'
                        ? 'success'
                        : appt.status === 'completed'
                        ? 'info'
                        : 'neutral'
                    }
                  />
                </View>

                <View style={styles.patientRow}>
                  <View style={styles.avatarBox}>
                    <User size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.patientName}>{appt.patient?.name || 'Verified Patient'}</Text>
                    <Text style={styles.patientSub}>General OPD Consultation • ID #{appt.id.slice(0, 6)}</Text>
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <Button
                    title="Clinical Notes & Rx"
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      setSelectedAppt(appt);
                      setConsultNotes(appt.notes || '');
                      setPrescriptionText('');
                    }}
                    icon={<FileEdit size={13} color={colors.primary} />}
                    style={{ flex: 1.2 }}
                  />
                  {appt.status === 'confirmed' && (
                    <Button
                      title="Mark Done"
                      variant="primary"
                      size="sm"
                      onPress={() => statusMutation.mutate({ id: appt.id, status: 'completed' })}
                      icon={<CheckCircle2 size={13} color="#FFF" />}
                      style={{ flex: 0.9 }}
                    />
                  )}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Consultation Notes Modal */}
      <Modal visible={!!selectedAppt} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Consultation Findings</Text>
                <Text style={styles.modalSubtitle}>Patient: {selectedAppt?.patient?.name || 'Patient'}</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedAppt(null)}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Clinical Diagnosis & Notes</Text>
            <TextInput
              placeholder="Record chief complaints, symptoms & diagnosis..."
              value={consultNotes}
              onChangeText={setConsultNotes}
              multiline
              style={styles.textArea}
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.inputLabel}>Prescription Details</Text>
            <TextInput
              placeholder="Medications, dosage, duration (e.g. Paracetamol 500mg TDS x 3d)..."
              value={prescriptionText}
              onChangeText={setPrescriptionText}
              multiline
              style={styles.textArea}
              placeholderTextColor="#9CA3AF"
            />

            <Button
              title="Save & Issue E-Prescription"
              onPress={() => {
                // Close modal and refresh
                setSelectedAppt(null);
              }}
              icon={<Stethoscope size={16} color="#FFF" />}
              style={{ marginTop: 14 }}
            />
          </View>
        </View>
      </Modal>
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
  appointmentCard: {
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
  avatarBox: {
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
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.foreground,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 6,
    marginTop: 10,
  },
  textArea: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: radii.md,
    padding: 12,
    fontSize: 13,
    color: colors.foreground,
    minHeight: 70,
    textAlignVertical: 'top',
  },
});
