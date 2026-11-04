import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  SafeAreaView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Heart,
  Star,
  Video,
  Users,
  MessageSquare,
  Award,
  Stethoscope,
  ArrowRight,
  ShieldCheck,
  MapPin,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { doctorsApi } from '../../src/api/doctors';
import { Doctor } from '../../src/types';

const { width } = Dimensions.get('window');

const DOCTOR_CUTOUT_IMAGES: Record<string, any> = {
  michael: require('../../assets/images/card-doctor-transparent.png'),
  sarah: require('../../assets/images/doctor-sarah-johnson.jpg'),
  ananya: require('../../assets/images/doctor-ananya-sharma-hd.jpg'),
  amit: require('../../assets/images/doctor-amit-patel-hd.jpg'),
  default: require('../../assets/images/card-doctor-transparent.png'),
};

export default function DoctorDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [isFavorite, setIsFavorite] = useState(false);
  const [selectedModality, setSelectedModality] = useState<'video' | 'in_person' | 'chat'>('video');
  const [selectedDateIndex, setSelectedDateIndex] = useState(0);

  // Generate the next 6 available dates
  const availableDates = useMemo(() => {
    const list = [];
    const today = new Date();
    for (let i = 0; i < 6; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const monthName = d.toLocaleDateString('en-US', { month: 'short' });
      const dateNum = d.getDate();
      const iso = d.toISOString().split('T')[0];
      list.push({
        dayName,
        dateText: `${monthName} ${dateNum}`,
        iso,
      });
    }
    return list;
  }, []);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['doctor-detail', id],
    queryFn: () => doctorsApi.getDoctor(id || ''),
    enabled: !!id,
  });

  const doctor: Doctor | undefined = data?.doctor;

  const doctorImage = useMemo(() => {
    if (!doctor?.name) return DOCTOR_CUTOUT_IMAGES.default;
    const lower = doctor.name.toLowerCase();
    if (lower.includes('sarah')) return DOCTOR_CUTOUT_IMAGES.sarah;
    if (lower.includes('michael') || lower.includes('chen')) return DOCTOR_CUTOUT_IMAGES.michael;
    if (lower.includes('ananya')) return DOCTOR_CUTOUT_IMAGES.ananya;
    if (lower.includes('amit')) return DOCTOR_CUTOUT_IMAGES.amit;
    return DOCTOR_CUTOUT_IMAGES.default;
  }, [doctor?.name]);

  const docName = doctor?.name || 'Dr. Michael Chen';
  const specialty = doctor?.profile?.specialty || 'Cardiologist';
  const experienceYears = doctor?.profile?.experienceYears || 8;
  const bio =
    doctor?.profile?.bio ||
    `${docName} is a board-certified ${specialty.toLowerCase()} with over ${experienceYears} years of experience in treating cardiovascular health, hypertension, and patient care.`;

  const specializations = useMemo(() => {
    if (specialty.toLowerCase().includes('cardio')) {
      return ['Heart Health', 'Hypertension', 'Cardiology'];
    }
    if (specialty.toLowerCase().includes('derma')) {
      return ['Skin Care', 'Acne Treatment', 'Dermatology'];
    }
    if (specialty.toLowerCase().includes('pediatr')) {
      return ['Child Health', 'Immunization', 'Pediatrics'];
    }
    return [specialty, 'General Health', 'Preventive Care'];
  }, [specialty]);

  const handleBookNow = () => {
    const selectedDate = availableDates[selectedDateIndex]?.iso;
    router.push({
      pathname: '/appointment/book',
      params: {
        doctorId: doctor?.id || id || '',
        doctorName: docName,
        date: selectedDate,
        modality: selectedModality,
      },
    });
  };

  return (
    <View style={styles.container}>
      {/* Scrollable View */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Hero with Mint Backdrop and Cutout Image */}
        <View style={styles.heroSection}>
          <SafeAreaView style={styles.topNav}>
            <TouchableOpacity
              style={styles.iconCircleBtn}
              onPress={() => router.back()}
              accessibilityLabel="Go back"
            >
              <ArrowLeft size={20} color="#0F172A" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.iconCircleBtn}
              onPress={() => setIsFavorite(!isFavorite)}
              accessibilityLabel="Add to favorites"
            >
              <Heart
                size={20}
                color={isFavorite ? '#EF4444' : '#0F172A'}
                fill={isFavorite ? '#EF4444' : 'transparent'}
              />
            </TouchableOpacity>
          </SafeAreaView>

          {/* Centered Doctor Portrait */}
          <View style={styles.imageWrapper}>
            <Image
              source={doctorImage}
              style={styles.doctorPhoto}
              resizeMode="contain"
            />
          </View>

          {/* Top Rated Floating Pill */}
          <View style={styles.topRatedBadge}>
            <Star size={13} color="#059669" fill="#059669" />
            <Text style={styles.topRatedText}>Top Rated</Text>
          </View>
        </View>

        {/* Overlapping White Details Sheet */}
        <View style={styles.sheetContainer}>
          {/* Doctor Name & Specialty */}
          <View style={styles.headerInfo}>
            <Text style={styles.doctorName}>{docName}</Text>

            <View style={styles.metaRow}>
              <View style={styles.specialtyWrapper}>
                <View style={styles.specialtyIconCircle}>
                  <Stethoscope size={14} color="#047857" />
                </View>
                <Text style={styles.specialtyText}>{specialty}</Text>
              </View>

              <Text style={styles.experienceText}>{experienceYears}+ Years Experience</Text>
            </View>

            {/* Rating row */}
            <View style={styles.ratingRow}>
              <Star size={15} color="#F59E0B" fill="#F59E0B" />
              <Text style={styles.ratingScore}>4.8</Text>
              <Text style={styles.reviewsCount}>(248 reviews)</Text>
            </View>
          </View>

          {/* 3 Consultation Modalities */}
          <View style={styles.modalitiesRow}>
            {/* Video Call */}
            <TouchableOpacity
              style={[
                styles.modalityCard,
                selectedModality === 'video' && styles.modalityCardActive,
              ]}
              onPress={() => setSelectedModality('video')}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.modalityIconCircle,
                  selectedModality === 'video' && styles.modalityIconCircleActive,
                ]}
              >
                <Video
                  size={20}
                  color={selectedModality === 'video' ? '#047857' : '#64748B'}
                />
              </View>
              <Text
                style={[
                  styles.modalityTitle,
                  selectedModality === 'video' && styles.modalityTitleActive,
                ]}
              >
                Video Call
              </Text>
            </TouchableOpacity>

            {/* In-Person */}
            <TouchableOpacity
              style={[
                styles.modalityCard,
                selectedModality === 'in_person' && styles.modalityCardActive,
              ]}
              onPress={() => setSelectedModality('in_person')}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.modalityIconCircle,
                  selectedModality === 'in_person' && styles.modalityIconCircleActive,
                ]}
              >
                <Users
                  size={20}
                  color={selectedModality === 'in_person' ? '#047857' : '#64748B'}
                />
              </View>
              <Text
                style={[
                  styles.modalityTitle,
                  selectedModality === 'in_person' && styles.modalityTitleActive,
                ]}
              >
                In-Person
              </Text>
            </TouchableOpacity>

            {/* Chat */}
            <TouchableOpacity
              style={[
                styles.modalityCard,
                selectedModality === 'chat' && styles.modalityCardActive,
              ]}
              onPress={() => setSelectedModality('chat')}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.modalityIconCircle,
                  selectedModality === 'chat' && styles.modalityIconCircleActive,
                ]}
              >
                <MessageSquare
                  size={20}
                  color={selectedModality === 'chat' ? '#047857' : '#64748B'}
                />
              </View>
              <Text
                style={[
                  styles.modalityTitle,
                  selectedModality === 'chat' && styles.modalityTitleActive,
                ]}
              >
                Chat
              </Text>
            </TouchableOpacity>
          </View>

          {/* About Doctor */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About Doctor</Text>
            <Text style={styles.bioText}>{bio}</Text>
          </View>

          {/* Specializations */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Specializations</Text>
            <View style={styles.tagsContainer}>
              {specializations.map((spec, index) => (
                <View key={index} style={styles.tagChip}>
                  <Text style={styles.tagChipText}>{spec}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Available Slots */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Available Slots</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.datesList}
            >
              {availableDates.map((item, index) => {
                const isSelected = selectedDateIndex === index;
                return (
                  <TouchableOpacity
                    key={index}
                    style={[styles.datePill, isSelected && styles.datePillActive]}
                    onPress={() => setSelectedDateIndex(index)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[styles.dateDayText, isSelected && styles.dateDayTextActive]}
                    >
                      {item.dayName}
                    </Text>
                    <Text
                      style={[styles.dateNumText, isSelected && styles.dateNumTextActive]}
                    >
                      {item.dateText}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.bookCtaBtn}
          onPress={handleBookNow}
          activeOpacity={0.85}
        >
          <Text style={styles.bookCtaText}>Book Appointment</Text>
          <ArrowRight size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAF9',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  // Top Hero
  heroSection: {
    height: 340,
    backgroundColor: '#D8F3E5',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  topNav: {
    position: 'absolute',
    top: 12,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  iconCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  imageWrapper: {
    width: '100%',
    height: 270,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  doctorPhoto: {
    width: width * 0.75,
    height: 260,
  },
  topRatedBadge: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    zIndex: 5,
  },
  topRatedText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
  },
  // Sheet
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -26,
    paddingHorizontal: 22,
    paddingTop: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 4,
  },
  headerInfo: {
    marginBottom: 20,
  },
  doctorName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  specialtyWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  specialtyIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E6F7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  specialtyText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#047857',
  },
  experienceText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  ratingScore: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  reviewsCount: {
    fontSize: 13,
    color: '#64748B',
  },
  // Modalities
  modalitiesRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 26,
  },
  modalityCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAF9',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modalityCardActive: {
    borderColor: '#047857',
    backgroundColor: '#ECFDF5',
  },
  modalityIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalityIconCircleActive: {
    backgroundColor: '#D1FAE5',
  },
  modalityTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  modalityTitleActive: {
    color: '#047857',
    fontWeight: '700',
  },
  // Sections
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 10,
    letterSpacing: -0.2,
  },
  bioText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#475569',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F8FAF9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tagChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  // Available Slots
  datesList: {
    gap: 10,
    paddingVertical: 4,
  },
  datePill: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#F8FAF9',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    minWidth: 78,
  },
  datePillActive: {
    backgroundColor: '#047857',
    borderColor: '#047857',
  },
  dateDayText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 2,
  },
  dateDayTextActive: {
    color: '#D1FAE5',
  },
  dateNumText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  dateNumTextActive: {
    color: '#FFFFFF',
  },
  // Bottom Sticky CTA
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 8,
  },
  bookCtaBtn: {
    backgroundColor: '#047857',
    borderRadius: 28,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#047857',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  bookCtaText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
