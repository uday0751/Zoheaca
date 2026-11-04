import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  FileText,
  CreditCard,
  Star,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Stethoscope,
  Video,
  Building,
} from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { colors, radii } from '../../src/theme/colors';
import { appointmentsApi } from '../../src/api/appointments';
import { reviewsApi } from '../../src/api/reviews';
import { AppointmentStatus } from '../../src/types';

export default function AppointmentDetailScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Query appointment detail
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['appointment-detail', id],
    queryFn: () => appointmentsApi.getAppointment(id!),
    enabled: !!id,
  });

  const appointment = data?.appointment;

  // Query consultation notes & diagnosis
  const { data: consultationData } = useQuery({
    queryKey: ['appointment-consultation', id],
    queryFn: () => appointmentsApi.getConsultation(id!),
    enabled: !!id && (appointment?.status === 'completed' || appointment?.status === 'confirmed'),
    retry: false,
  });

  // Query invoice & payment status
  const { data: invoiceData } = useQuery({
    queryKey: ['appointment-invoice', id],
    queryFn: () => appointmentsApi.getInvoice(id!),
    enabled: !!id,
    retry: false,
  });

  // Cancel Appointment Mutation
  const cancelMutation = useMutation({
    mutationFn: () => appointmentsApi.cancelAppointment(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointment-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['my-appointments'] });
      queryClient.invalidateQueries({ queryKey: ['my-appointments-home'] });
      setActionMsg('Appointment cancelled successfully.');
    },
    onError: (err: any) => {
      setActionMsg(err.response?.data?.message || 'Failed to cancel appointment.');
    },
  });

  // Review submission mutation
  const reviewMutation = useMutation({
    mutationFn: () =>
      reviewsApi.createReview({
        appointmentId: id,
        doctorId: appointment?.doctorId || '',
        rating,
        comment: reviewComment,
      }),
    onSuccess: () => {
      setReviewSubmitted(true);
      setActionMsg('Review submitted! Thank you for your feedback.');
    },
    onError: (err: any) => {
      setActionMsg(err.response?.data?.message || 'Failed to submit review.');
    },
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading appointment details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!appointment) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Appointment Details</Text>
        </View>
        <View style={styles.notFoundBox}>
          <AlertCircle size={36} color={colors.destructive} style={{ marginBottom: 12 }} />
          <Text style={styles.notFoundTitle}>Appointment Not Found</Text>
          <Button title="Back to Appointments" onPress={() => router.back()} style={{ marginTop: 12 }} />
        </View>
      </SafeAreaView>
    );
  }

  const canCancel =
    appointment.status === 'pending' ||
    appointment.status === 'assigned' ||
    appointment.status === 'confirmed';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Appointment #{appointment.id.slice(0, 8).toUpperCase()}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {actionMsg && (
          <View style={styles.actionBanner}>
            <Text style={styles.actionText}>{actionMsg}</Text>
          </View>
        )}

        {/* Status & Doctor Hero Card */}
        <Card style={styles.heroCard}>
          <View style={styles.statusRow}>
            <Badge
              label={appointment.status}
              variant={
                appointment.status === 'confirmed'
                  ? 'success'
                  : appointment.status === 'completed'
                  ? 'info'
                  : appointment.status === 'cancelled'
                  ? 'destructive'
                  : 'warning'
              }
            />
            <Badge
              label={appointment.type ? appointment.type.toUpperCase() : 'CLINIC VISIT'}
              variant="neutral"
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.doctorInfoRow}>
            <View style={styles.docAvatar}>
              <Text style={styles.docAvatarText}>
                {appointment.doctor?.name ? appointment.doctor.name.replace('Dr. ', '').slice(0, 2).toUpperCase() : 'DR'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.doctorName}>{appointment.doctor?.name || 'Assigned Specialist'}</Text>
              <Text style={styles.doctorSub}>{appointment.organization?.name || 'Zoheaca Healthcare'}</Text>
            </View>
          </View>

          <View style={styles.metaBox}>
            <View style={styles.metaRow}>
              <Calendar size={16} color={colors.primary} />
              <Text style={styles.metaText}>{appointment.date}</Text>
            </View>
            <View style={styles.metaRow}>
              <Clock size={16} color={colors.primary} />
              <Text style={styles.metaText}>{appointment.timeSlot}</Text>
            </View>
            <View style={styles.metaRow}>
              <MapPin size={16} color={colors.primary} />
              <Text style={styles.metaText}>{appointment.organization?.address || 'Clinic Facility'}</Text>
            </View>
          </View>
        </Card>

        {/* Clinical Consultation Notes (if available) */}
        {consultationData?.consultation && (
          <Card style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <Stethoscope size={18} color={colors.primary} />
              <Text style={styles.sectionTitle}>Doctor's Consultation Notes</Text>
            </View>
            <Text style={styles.notesText}>{consultationData.consultation.notes || 'No written notes provided.'}</Text>
            {consultationData.consultation.diagnosis && (
              <View style={styles.diagnosisBox}>
                <Text style={styles.diagnosisLabel}>Clinical Diagnosis:</Text>
                <Text style={styles.diagnosisVal}>{consultationData.consultation.diagnosis}</Text>
              </View>
            )}
          </Card>
        )}

        {/* Invoice & Payment Information */}
        {invoiceData?.invoice && (
          <Card style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <CreditCard size={18} color={colors.primary} />
              <Text style={styles.sectionTitle}>Billing & Receipt</Text>
            </View>
            <View style={styles.invoiceRow}>
              <Text style={styles.invoiceLabel}>Status</Text>
              <Badge
                label={invoiceData.invoice.status.toUpperCase()}
                variant={invoiceData.invoice.status === 'paid' ? 'success' : 'warning'}
              />
            </View>
            <View style={styles.invoiceRow}>
              <Text style={styles.invoiceLabel}>Amount</Text>
              <Text style={styles.invoiceVal}>₹{invoiceData.invoice.amount || 800}</Text>
            </View>
          </Card>
        )}

        {/* Post-Visit Review Form (For completed visits) */}
        {appointment.status === 'completed' && !reviewSubmitted && (
          <Card style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <Star size={18} color="#F59E0B" fill="#F59E0B" />
              <Text style={styles.sectionTitle}>Rate Your Consultation</Text>
            </View>
            <Text style={styles.reviewSub}>How was your experience with Dr. {appointment.doctor?.name || 'Specialist'}?</Text>

            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <TouchableOpacity key={s} onPress={() => setRating(s)} style={{ padding: 4 }}>
                  <Star
                    size={28}
                    color={s <= rating ? '#F59E0B' : colors.border}
                    fill={s <= rating ? '#F59E0B' : 'transparent'}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Input
              label="Feedback & Clinical Care Comments"
              placeholder="e.g. Very patient doctor, explained the diagnosis clearly."
              value={reviewComment}
              onChangeText={setReviewComment}
              multiline
              numberOfLines={3}
              style={{ minHeight: 60, textAlignVertical: 'top' }}
            />

            <Button
              title="Submit Doctor Review"
              size="sm"
              onPress={() => reviewMutation.mutate()}
              loading={reviewMutation.isPending}
            />
          </Card>
        )}

        {/* Actions (Cancel / Reschedule) */}
        {canCancel && (
          <View style={styles.actionBtnGroup}>
            <Button
              title="Reschedule Appointment"
              variant="outline"
              onPress={() =>
                router.push({
                  pathname: '/appointment/book',
                  params: { doctorId: appointment.doctorId || '', organizationId: appointment.organizationId },
                })
              }
              style={{ flex: 1 }}
            />
            <Button
              title="Cancel Visit"
              variant="destructive"
              onPress={() => {
                cancelMutation.mutate();
              }}
              loading={cancelMutation.isPending}
              style={{ flex: 1 }}
            />
          </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: colors.mutedForeground,
  },
  notFoundBox: {
    padding: 32,
    alignItems: 'center',
  },
  notFoundTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  actionBanner: {
    backgroundColor: colors.surfaceAlt,
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.3)',
  },
  actionText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    textAlign: 'center',
  },
  heroCard: {
    padding: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: 14,
  },
  doctorInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  docAvatar: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  docAvatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  doctorSub: {
    fontSize: 13,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  metaBox: {
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: radii.md,
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    fontSize: 13,
    color: colors.foreground,
  },
  sectionCard: {
    padding: 16,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  notesText: {
    fontSize: 13,
    color: colors.foreground,
    lineHeight: 20,
  },
  diagnosisBox: {
    backgroundColor: colors.surfaceAlt,
    padding: 10,
    borderRadius: radii.sm,
    marginTop: 10,
  },
  diagnosisLabel: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
  },
  diagnosisVal: {
    fontSize: 13,
    color: colors.foreground,
    fontWeight: '600',
    marginTop: 2,
  },
  invoiceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  invoiceLabel: {
    fontSize: 13,
    color: colors.mutedForeground,
  },
  invoiceVal: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  reviewSub: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginBottom: 10,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  actionBtnGroup: {
    flexDirection: 'row',
    gap: 12,
  },
});
