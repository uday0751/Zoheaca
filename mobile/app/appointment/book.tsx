import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Video,
  Users,
  MessageSquare,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CreditCard,
  Building2,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { doctorsApi } from '../../src/api/doctors';
import { appointmentsApi } from '../../src/api/appointments';
import { useAuthStore } from '../../src/store/authStore';
import { AppointmentSlot } from '../../src/types';

// Helper to format date as YYYY-MM-DD
function formatDateISO(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Generate 14 selectable days
function getAvailableDays() {
  const days = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = 0; i < 14; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push({
      dateStr: formatDateISO(d),
      dayName: i === 0 ? 'Today' : dayNames[d.getDay()],
      dayNumber: d.getDate(),
      monthName: monthNames[d.getMonth()],
    });
  }
  return days;
}

function formatSlotTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${ampm}`;
  } catch {
    return isoString;
  }
}

export default function BookAppointmentScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { doctorId, doctorName, initialType, initialDate, date, modality } = useLocalSearchParams<{
    doctorId?: string;
    doctorName?: string;
    initialType?: string;
    initialDate?: string;
    date?: string;
    modality?: string;
  }>();

  const { isAuthenticated } = useAuthStore();
  const availableDays = getAvailableDays();

  // Screen 3 State
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [consultationType, setConsultationType] = useState<'video' | 'in_person' | 'chat'>(
    ((modality || initialType) as any) || 'video'
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    date || initialDate || availableDays[0].dateStr
  );
  const [selectedTime, setSelectedTime] = useState<string>('10:30 AM');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch doctor profile
  const { data: doctorData, isLoading: loadingDoctor } = useQuery({
    queryKey: ['doctor-detail', doctorId],
    queryFn: () => (doctorId ? doctorsApi.getDoctor(doctorId) : null),
    enabled: !!doctorId,
  });

  const doctor = doctorData?.doctor;
  const primaryOrg = doctor?.organizations?.[0];
  const fee = primaryOrg?.consultationFee ? Number(primaryOrg.consultationFee) : 650;
  const finalDoctorName = doctor?.name || doctorName || 'Dr. Michael Chen';
  const finalSpecialty = doctor?.profile?.specialty || 'Cardiologist';

  // Live Slots Query
  const { data: availabilityData, isLoading: loadingSlots } = useQuery({
    queryKey: ['doctor-availability', doctorId, selectedDate],
    queryFn: () => (doctorId ? doctorsApi.getAvailability(doctorId, selectedDate) : null),
    enabled: !!doctorId && !!selectedDate,
  });

  const rawSlots = availabilityData?.slots || [];
  const openSlots = rawSlots.filter((s) => s.status === 'open');

  // Automatically select the first open slot when openSlots loads or changes
  React.useEffect(() => {
    if (openSlots.length > 0) {
      if (!selectedSlotId || !openSlots.some((s) => s.id === selectedSlotId)) {
        setSelectedSlotId(openSlots[0].id);
        setSelectedTime(formatSlotTime(openSlots[0].slotStart));
      }
    } else {
      setSelectedSlotId(null);
    }
  }, [openSlots]);

  // Book Mutation (Atomic row lock in Postgres)
  const bookMutation = useMutation({
    mutationFn: (slotId: string) => appointmentsApi.bookAppointment(slotId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['my-appointments'] });
      queryClient.invalidateQueries({ queryKey: ['my-appointments-home'] });
      setBookingSuccess(data.appointment);
      setCurrentStep(3);
    },
    onError: (err: any) => {
      const status = err.response?.status;
      if (status === 409) {
        setErrorMsg('This slot was just booked by another patient. Please choose an alternate time.');
      } else if (status === 401) {
        setErrorMsg('Please sign in as a patient to confirm this appointment.');
      } else {
        setErrorMsg(err.response?.data?.message || 'Unable to book this appointment. Please try again.');
      }
    },
  });

  const handleContinue = () => {
    if (currentStep === 1) {
      if (!selectedSlotId) {
        setErrorMsg('Please select an available appointment slot before proceeding.');
        return;
      }
      if (!isAuthenticated) {
        router.push('/(auth)/login');
        return;
      }
      setErrorMsg(null);
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      if (!selectedSlotId) {
        setErrorMsg('No valid slot selected. Please go back and select a slot.');
        return;
      }
      bookMutation.mutate(selectedSlotId);
    }
  };

  const getDayLabel = (dateStr: string) => {
    const d = new Date(dateStr);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${dayNames[d.getDay()]}, ${monthNames[d.getMonth()]} ${d.getDate()}`;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => {
            if (currentStep > 1 && !bookingSuccess) {
              setCurrentStep((s) => (s - 1) as any);
            } else {
              router.back();
            }
          }}
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color="#0F172A" />
        </TouchableOpacity>
        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle}>Book Appointment</Text>
          <Text style={styles.headerSubtitle}>
            Choose your preferred date, time and consultation type to continue.
          </Text>
        </View>
      </View>

      {/* Stepper Progress Bar (Details -> Payment -> Confirmation) */}
      <View style={styles.stepperContainer}>
        {/* Step 1 */}
        <View style={styles.stepItem}>
          <View style={[styles.stepCircle, currentStep >= 1 ? styles.stepCircleActive : styles.stepCircleInactive]}>
            <Text style={[styles.stepNumber, currentStep >= 1 ? styles.stepNumberActive : styles.stepNumberInactive]}>
              1
            </Text>
          </View>
          <Text style={[styles.stepLabel, currentStep >= 1 && styles.stepLabelActive]}>Details</Text>
        </View>

        <View style={[styles.stepLine, currentStep >= 2 ? styles.stepLineActive : styles.stepLineInactive]} />

        {/* Step 2 */}
        <View style={styles.stepItem}>
          <View style={[styles.stepCircle, currentStep >= 2 ? styles.stepCircleActive : styles.stepCircleInactive]}>
            <Text style={[styles.stepNumber, currentStep >= 2 ? styles.stepNumberActive : styles.stepNumberInactive]}>
              2
            </Text>
          </View>
          <Text style={[styles.stepLabel, currentStep >= 2 && styles.stepLabelActive]}>Payment</Text>
        </View>

        <View style={[styles.stepLine, currentStep >= 3 ? styles.stepLineActive : styles.stepLineInactive]} />

        {/* Step 3 */}
        <View style={styles.stepItem}>
          <View style={[styles.stepCircle, currentStep >= 3 ? styles.stepCircleActive : styles.stepCircleInactive]}>
            <Text style={[styles.stepNumber, currentStep >= 3 ? styles.stepNumberActive : styles.stepNumberInactive]}>
              3
            </Text>
          </View>
          <Text style={[styles.stepLabel, currentStep >= 3 && styles.stepLabelActive]}>Confirmation</Text>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {errorMsg && (
          <View style={styles.errorBox}>
            <AlertCircle size={18} color="#EF4444" />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        {/* STEP 1: Details (Consultation Type, Date, Time) */}
        {currentStep === 1 && (
          <>
            {/* Consultation Type Selection */}
            <Text style={styles.sectionTitle}>Consultation Type</Text>
            <View style={styles.consultTypeRow}>
              {/* Video Call */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setConsultationType('video')}
                style={[styles.typeCard, consultationType === 'video' && styles.typeCardActive]}
              >
                <View style={[styles.typeIconBox, consultationType === 'video' && styles.typeIconBoxActive]}>
                  <Video size={22} color={consultationType === 'video' ? '#047857' : '#64748B'} />
                </View>
                <Text style={[styles.typeTitle, consultationType === 'video' && styles.typeTitleActive]}>
                  Video Call
                </Text>
                <Text style={styles.typeSubtitle}>Talk from home</Text>
              </TouchableOpacity>

              {/* In-Person */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setConsultationType('in_person')}
                style={[styles.typeCard, consultationType === 'in_person' && styles.typeCardActive]}
              >
                <View style={[styles.typeIconBox, consultationType === 'in_person' && styles.typeIconBoxActive]}>
                  <Users size={22} color={consultationType === 'in_person' ? '#047857' : '#64748B'} />
                </View>
                <Text style={[styles.typeTitle, consultationType === 'in_person' && styles.typeTitleActive]}>
                  In-Person
                </Text>
                <Text style={styles.typeSubtitle}>Visit the clinic</Text>
              </TouchableOpacity>

              {/* Chat */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setConsultationType('chat')}
                style={[styles.typeCard, consultationType === 'chat' && styles.typeCardActive]}
              >
                <View style={[styles.typeIconBox, consultationType === 'chat' && styles.typeIconBoxActive]}>
                  <MessageSquare size={22} color={consultationType === 'chat' ? '#047857' : '#64748B'} />
                </View>
                <Text style={[styles.typeTitle, consultationType === 'chat' && styles.typeTitleActive]}>
                  Chat
                </Text>
                <Text style={styles.typeSubtitle}>Message doctor</Text>
              </TouchableOpacity>
            </View>

            {/* Select Date Horizontal Scroll */}
            <Text style={styles.sectionTitle}>Select Date</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.datesScroll}>
              {availableDays.map((d) => {
                const isSelected = selectedDate === d.dateStr;
                return (
                  <TouchableOpacity
                    key={d.dateStr}
                    activeOpacity={0.8}
                    onPress={() => setSelectedDate(d.dateStr)}
                    style={[styles.datePill, isSelected ? styles.datePillActive : styles.datePillInactive]}
                  >
                    <Text style={[styles.datePillDay, isSelected ? styles.dateTextActive : styles.dateTextInactive]}>
                      {d.dayName}
                    </Text>
                    <Text style={[styles.datePillNum, isSelected ? styles.dateTextActive : styles.dateTextInactive]}>
                      {d.monthName} {d.dayNumber}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Available Time Grid */}
            <Text style={styles.sectionTitle}>Available Time</Text>
            {loadingSlots ? (
              <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={{ fontSize: 13, color: colors.mutedForeground, marginTop: 8 }}>
                  Checking live slot availability...
                </Text>
              </View>
            ) : openSlots.length === 0 ? (
              <View style={{ padding: 18, backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', marginBottom: 12 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.foreground }}>
                  No open consultation slots on this date
                </Text>
                <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 4, textAlign: 'center' }}>
                  The clinician has no available slots scheduled on {selectedDate}. Please select another date above.
                </Text>
              </View>
            ) : (
              <View style={styles.timeGrid}>
                {openSlots.map((slot) => {
                  const formatted = formatSlotTime(slot.slotStart);
                  const isSelected = selectedSlotId === slot.id;
                  return (
                    <TouchableOpacity
                      key={slot.id}
                      activeOpacity={0.8}
                      onPress={() => {
                        setSelectedSlotId(slot.id);
                        setSelectedTime(formatted);
                        setErrorMsg(null);
                      }}
                      style={[styles.timeSlotPill, isSelected ? styles.timeSlotActive : styles.timeSlotInactive]}
                    >
                      <Text style={[styles.timeSlotText, isSelected ? styles.timeTextActive : styles.timeTextInactive]}>
                        {formatted}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </>
        )}

        {/* STEP 2: Payment Review */}
        {currentStep === 2 && (
          <View style={styles.paymentContainer}>
            <Text style={styles.sectionTitle}>Consultation Summary</Text>
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Doctor</Text>
                <Text style={styles.summaryVal}>{finalDoctorName}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Specialty</Text>
                <Text style={styles.summaryVal}>{finalSpecialty}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Mode</Text>
                <Text style={styles.summaryVal}>
                  {consultationType === 'video' ? 'Video Consultation' : consultationType === 'in_person' ? 'Clinic Visit' : 'Chat'}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Scheduled</Text>
                <Text style={styles.summaryVal}>
                  {getDayLabel(selectedDate)} • {selectedTime}
                </Text>
              </View>

              <View style={styles.summaryDivider} />

              <View style={styles.summaryRow}>
                <Text style={styles.feeTotalLabel}>Consultation Fee</Text>
                <Text style={styles.feeTotalVal}>₹{fee}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Platform Healthcare Fee</Text>
                <Text style={styles.summaryVal}>FREE (Zoheaca Care)</Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Payment Method</Text>
            <View style={styles.paymentMethodCard}>
              <CreditCard size={22} color="#047857" />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.paymentMethodTitle}>Razorpay / UPI / Card</Text>
                <Text style={styles.paymentMethodSub}>Pay securely with Instant Confirmation</Text>
              </View>
              <ShieldCheck size={20} color="#059669" />
            </View>
          </View>
        )}

        {/* STEP 3: Confirmation */}
        {currentStep === 3 && (
          <View style={styles.confirmationBox}>
            <View style={styles.confirmedIconCircle}>
              <CheckCircle2 size={48} color="#047857" />
            </View>
            <Text style={styles.confirmTitle}>Appointment Confirmed!</Text>
            <Text style={styles.confirmSubtitle}>
              Your appointment with {finalDoctorName} has been guaranteed with zero double booking.
            </Text>

            <View style={styles.confirmDetailsCard}>
              <View style={styles.confirmDetailRow}>
                <Text style={styles.confirmLabel}>Booking ID</Text>
                <Text style={styles.confirmVal}>#{bookingSuccess?.id?.slice(0, 8)?.toUpperCase() || 'ZH-98421'}</Text>
              </View>
              <View style={styles.confirmDetailRow}>
                <Text style={styles.confirmLabel}>Doctor</Text>
                <Text style={styles.confirmVal}>{finalDoctorName}</Text>
              </View>
              <View style={styles.confirmDetailRow}>
                <Text style={styles.confirmLabel}>Mode</Text>
                <Text style={styles.confirmVal}>{consultationType === 'video' ? 'Video Call' : 'In-Person Clinic'}</Text>
              </View>
              <View style={styles.confirmDetailRow}>
                <Text style={styles.confirmLabel}>Time</Text>
                <Text style={styles.confirmVal}>{getDayLabel(selectedDate)} • {selectedTime}</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Sticky Footer */}
      <View style={styles.bottomFooter}>
        {currentStep < 3 && (
          <View style={styles.miniDoctorBar}>
            <Image
              source={require('../../assets/images/doctor-sarah-johnson.jpg')}
              style={styles.miniDoctorAvatar}
            />
            <View style={styles.miniDoctorInfo}>
              <Text style={styles.miniDoctorName}>{finalDoctorName}</Text>
              <Text style={styles.miniDoctorSub}>
                {finalSpecialty} • {consultationType === 'video' ? 'Video Call' : 'In-Person'}
              </Text>
            </View>
            <View style={styles.miniTimeBox}>
              <Text style={styles.miniTimeDate}>{getDayLabel(selectedDate)}</Text>
              <Text style={styles.miniTimeHour}>{selectedTime}</Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={currentStep === 3 ? () => router.push('/appointments') : handleContinue}
          style={styles.continueBtn}
        >
          {bookMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.continueBtnText}>
                {currentStep === 1 ? 'Continue →' : currentStep === 2 ? `Pay ₹${fee} & Confirm →` : 'View My Appointments →'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAF9',
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  headerTitleBox: {},
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: '#047857',
  },
  stepCircleInactive: {
    backgroundColor: '#F3F4F6',
  },
  stepNumber: {
    fontSize: 12,
    fontWeight: '700',
  },
  stepNumberActive: {
    color: '#FFFFFF',
  },
  stepNumberInactive: {
    color: '#9CA3AF',
  },
  stepLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  stepLabelActive: {
    color: '#047857',
    fontWeight: '700',
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 8,
    marginBottom: 16,
  },
  stepLineActive: {
    backgroundColor: '#047857',
  },
  stepLineInactive: {
    backgroundColor: '#E5E7EB',
  },
  content: {
    padding: 18,
    gap: 16,
    paddingBottom: 120,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: 12,
    borderRadius: radii.md,
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#B91C1C',
    flex: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  consultTypeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  typeCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  typeCardActive: {
    borderColor: '#047857',
    backgroundColor: '#E6F7ED',
  },
  typeIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F8FAF9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  typeIconBoxActive: {
    backgroundColor: '#FFFFFF',
  },
  typeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  typeTitleActive: {
    color: '#047857',
  },
  typeSubtitle: {
    fontSize: 10,
    color: '#64748B',
    textAlign: 'center',
  },
  datesScroll: {
    gap: 10,
    paddingVertical: 4,
  },
  datePill: {
    width: 72,
    height: 72,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
  },
  datePillActive: {
    backgroundColor: '#047857',
    borderColor: '#047857',
  },
  datePillInactive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  datePillDay: {
    fontSize: 11,
    fontWeight: '600',
  },
  datePillNum: {
    fontSize: 12,
    fontWeight: '800',
  },
  dateTextActive: {
    color: '#FFFFFF',
  },
  dateTextInactive: {
    color: '#4B5563',
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  timeSlotPill: {
    width: '31%',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  timeSlotActive: {
    backgroundColor: '#047857',
    borderColor: '#047857',
  },
  timeSlotInactive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  timeSlotText: {
    fontSize: 12,
    fontWeight: '700',
  },
  timeTextActive: {
    color: '#FFFFFF',
  },
  timeTextInactive: {
    color: '#0F172A',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    gap: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 13,
    color: '#64748B',
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 4,
  },
  feeTotalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  feeTotalVal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#047857',
  },
  paymentMethodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
  },
  paymentMethodTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  paymentMethodSub: {
    fontSize: 11,
    color: '#64748B',
  },
  paymentContainer: {
    gap: 14,
  },
  confirmationBox: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  confirmedIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E6F7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  confirmTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  confirmSubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    maxWidth: 280,
  },
  confirmDetailsCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    gap: 12,
  },
  confirmDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  confirmLabel: {
    fontSize: 13,
    color: '#64748B',
  },
  confirmVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  bottomFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 8,
  },
  miniDoctorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  miniDoctorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
  },
  miniDoctorInfo: {
    flex: 1,
  },
  miniDoctorName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  miniDoctorSub: {
    fontSize: 11,
    color: '#64748B',
  },
  miniTimeBox: {
    alignItems: 'flex-end',
  },
  miniTimeDate: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  miniTimeHour: {
    fontSize: 11,
    color: '#64748B',
  },
  continueBtn: {
    backgroundColor: '#047857',
    borderRadius: 25,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#047857',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  continueBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
