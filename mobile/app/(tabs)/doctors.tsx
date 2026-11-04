import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Search, Star, MapPin, Calendar, Award, Building2, TestTube2, Stethoscope, ChevronRight, User } from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { colors, radii } from '../../src/theme/colors';
import { doctorsApi } from '../../src/api/doctors';
import { discoveryApi } from '../../src/api/discovery';

const DOCTOR_PORTRAITS: Record<string, any> = {
  michael: require('../../assets/images/card-doctor-transparent.png'),
  sarah: require('../../assets/images/doctor-sarah-johnson.jpg'),
  ananya: require('../../assets/images/doctor-ananya-sharma-hd.jpg'),
  amit: require('../../assets/images/doctor-amit-patel-hd.jpg'),
  default: require('../../assets/images/card-doctor-transparent.png'),
};

function getDoctorPortrait(name: string) {
  const lower = (name || '').toLowerCase();
  if (lower.includes('sarah') || lower.includes('johnson')) return DOCTOR_PORTRAITS.sarah;
  if (lower.includes('michael') || lower.includes('chen')) return DOCTOR_PORTRAITS.michael;
  if (lower.includes('ananya') || lower.includes('sharma')) return DOCTOR_PORTRAITS.ananya;
  if (lower.includes('amit') || lower.includes('patel')) return DOCTOR_PORTRAITS.amit;
  return DOCTOR_PORTRAITS.default;
}

const SPECIALTIES = ['All', 'Cardiology', 'Dermatology', 'Orthopedics', 'Pediatrics', 'Neurology', 'General'];

export default function DoctorsScreen() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<'doctors' | 'hospitals' | 'labs'>('doctors');
  const [search, setSearch] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');

  // Query live verified doctors
  const {
    data: doctorsData,
    isLoading: loadingDoctors,
    isError: isDoctorsError,
    refetch: refetchDoctors,
  } = useQuery({
    queryKey: ['doctors-list', selectedSpecialty],
    queryFn: () =>
      doctorsApi.listDoctors({
        specialty: selectedSpecialty === 'All' ? undefined : selectedSpecialty,
      }),
    enabled: activeCategory === 'doctors',
  });

  // Query live discovery hospitals
  const {
    data: hospitalsData,
    isLoading: loadingHospitals,
  } = useQuery({
    queryKey: ['discovery-hospitals'],
    queryFn: () => discoveryApi.searchHospitals(),
    enabled: activeCategory === 'hospitals',
  });

  // Query live discovery labs
  const {
    data: labsData,
    isLoading: loadingLabs,
  } = useQuery({
    queryKey: ['discovery-labs'],
    queryFn: () => discoveryApi.searchLabs(),
    enabled: activeCategory === 'labs',
  });

  const rawDoctors = doctorsData?.doctors || [];
  const filteredDoctors = rawDoctors.filter((doc) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    const nameMatch = doc.name.toLowerCase().includes(term);
    const specMatch = doc.profile?.specialty?.toLowerCase().includes(term);
    return nameMatch || specMatch;
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header title="Discover Care" subtitle="Verified Doctors, Hospitals & Diagnostic Labs" showNotification={false} />

      <View style={styles.searchContainer}>
        {/* Category Segmented Switcher */}
        <View style={styles.categoryRow}>
          <TouchableOpacity
            onPress={() => setActiveCategory('doctors')}
            style={[styles.catBtn, activeCategory === 'doctors' && styles.catBtnActive]}
          >
            <Stethoscope size={14} color={activeCategory === 'doctors' ? colors.primary : colors.mutedForeground} />
            <Text style={[styles.catBtnText, activeCategory === 'doctors' && styles.catBtnTextActive]}>
              Doctors
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveCategory('hospitals')}
            style={[styles.catBtn, activeCategory === 'hospitals' && styles.catBtnActive]}
          >
            <Building2 size={14} color={activeCategory === 'hospitals' ? colors.primary : colors.mutedForeground} />
            <Text style={[styles.catBtnText, activeCategory === 'hospitals' && styles.catBtnTextActive]}>
              Hospitals
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveCategory('labs')}
            style={[styles.catBtn, activeCategory === 'labs' && styles.catBtnActive]}
          >
            <TestTube2 size={14} color={activeCategory === 'labs' ? colors.primary : colors.mutedForeground} />
            <Text style={[styles.catBtnText, activeCategory === 'labs' && styles.catBtnTextActive]}>
              Diagnostic Labs
            </Text>
          </TouchableOpacity>
        </View>

        <Input
          placeholder={
            activeCategory === 'doctors'
              ? 'Search doctor or specialty...'
              : activeCategory === 'hospitals'
              ? 'Search hospital name or city...'
              : 'Search diagnostic labs...'
          }
          value={search}
          onChangeText={setSearch}
          leftIcon={<Search size={18} color={colors.mutedForeground} />}
          style={styles.searchInput}
        />

        {/* Specialty Filter Pills (Visible in Doctors mode) */}
        {activeCategory === 'doctors' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
            {SPECIALTIES.map((spec) => {
              const isSelected = selectedSpecialty === spec;
              return (
                <TouchableOpacity
                  key={spec}
                  onPress={() => setSelectedSpecialty(spec)}
                  style={[styles.pill, isSelected && styles.pillActive]}
                >
                  <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>{spec}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loadingDoctors}
            onRefresh={refetchDoctors}
            tintColor={colors.primary}
          />
        }
      >
        {/* DOCTORS LIST */}
        {activeCategory === 'doctors' && (
          <>
            {loadingDoctors ? (
              <View style={{ gap: 14 }}>
                <Skeleton height={140} borderRadius={radii.lg} />
                <Skeleton height={140} borderRadius={radii.lg} />
                <Skeleton height={140} borderRadius={radii.lg} />
              </View>
            ) : isDoctorsError ? (
              <EmptyState
                icon={<Stethoscope size={36} color={colors.destructive} />}
                title="Could not load doctors"
                description="Unable to connect to the healthcare directory. Please check your connection or tap below to retry."
                actionTitle="Retry"
                onAction={() => refetchDoctors()}
              />
            ) : filteredDoctors.length === 0 ? (
              <EmptyState
                icon={<Stethoscope size={36} color={colors.mutedForeground} />}
                title="No doctors found"
                description={
                  search
                    ? `No verified doctors match "${search}". Try adjusting your specialty or search term.`
                    : 'No doctors are currently available in this specialty.'
                }
                actionTitle="Reset Filters"
                onAction={() => { setSearch(''); setSelectedSpecialty('All'); }}
              />
            ) : (
              filteredDoctors.map((doc) => {
                const primaryOrg = doc.organizations?.[0];
                const fee = primaryOrg?.consultationFee || 750;
                const portrait = getDoctorPortrait(doc.name);
                return (
                  <TouchableOpacity
                    key={doc.id}
                    activeOpacity={0.88}
                    onPress={() => router.push(`/doctor/${doc.id}`)}
                  >
                    <Card style={styles.doctorCard}>
                      <View style={styles.cardHeader}>
                        <Image source={portrait} style={styles.doctorAvatarImg} />

                        <View style={styles.headerInfo}>
                          <View style={styles.titleRow}>
                            <Text style={styles.docName}>{doc.name}</Text>
                            <View style={styles.ratingBadge}>
                              <Star size={12} color="#F59E0B" fill="#F59E0B" />
                              <Text style={styles.ratingText}>4.8</Text>
                            </View>
                          </View>
                          <Text style={styles.docSpecialty}>
                            {doc.profile?.specialty || 'Medical Specialist'}
                          </Text>
                          <View style={styles.expRow}>
                            <Award size={12} color="#059669" />
                            <Text style={styles.expText}>
                              {doc.profile?.experienceYears || 8}+ Years Experience
                            </Text>
                          </View>
                        </View>
                      </View>

                      <View style={styles.locationRow}>
                        <MapPin size={13} color="#64748B" />
                        <Text style={styles.locationText}>
                          {primaryOrg?.clinicName || primaryOrg?.organization?.name || 'Zoheaca Medical Care'}
                          {primaryOrg?.organization?.city ? ` • ${primaryOrg.organization.city}` : ''}
                        </Text>
                      </View>

                      <View style={styles.footerRow}>
                        <View>
                          <Text style={styles.feeLabel}>Consultation Fee</Text>
                          <Text style={styles.feeValue}>₹{fee}</Text>
                        </View>

                        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                          <TouchableOpacity
                            style={styles.profileBtn}
                            onPress={() => router.push(`/doctor/${doc.id}`)}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.profileBtnText}>Profile</Text>
                          </TouchableOpacity>

                          <Button
                            title="Book Visit"
                            size="sm"
                            onPress={() =>
                              router.push({
                                pathname: '/appointment/book',
                                params: { doctorId: doc.id, doctorName: doc.name },
                              })
                            }
                            icon={<Calendar size={14} color="#FFF" />}
                          />
                        </View>
                      </View>
                    </Card>
                  </TouchableOpacity>
                );
              })
            )}
          </>
        )}

        {/* HOSPITALS LIST */}
        {activeCategory === 'hospitals' && (
          <>
            {loadingHospitals ? (
              <View style={{ gap: 14 }}>
                <Skeleton height={110} borderRadius={radii.lg} />
                <Skeleton height={110} borderRadius={radii.lg} />
              </View>
            ) : (hospitalsData || []).length === 0 ? (
              <EmptyState
                icon={<Building2 size={36} color={colors.mutedForeground} />}
                title="No facilities listed"
                description="Healthcare facilities will appear here once loaded."
              />
            ) : (
              (hospitalsData || []).map((hosp) => (
                <Card key={hosp.id} style={styles.facilityCard}>
                  <View style={styles.facilityTop}>
                    <View style={styles.facilityIcon}>
                      <Building2 size={22} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.facilityName}>{hosp.name}</Text>
                      <Text style={styles.facilityAddress}>{hosp.address} • {hosp.city}</Text>
                    </View>
                    <Badge label={hosp.type.toUpperCase()} variant="primary" />
                  </View>
                </Card>
              ))
            )}
          </>
        )}

        {/* LABS LIST */}
        {activeCategory === 'labs' && (
          <>
            {loadingLabs ? (
              <View style={{ gap: 14 }}>
                <Skeleton height={110} borderRadius={radii.lg} />
                <Skeleton height={110} borderRadius={radii.lg} />
              </View>
            ) : (labsData || []).length === 0 ? (
              <EmptyState
                icon={<TestTube2 size={36} color={colors.mutedForeground} />}
                title="No diagnostic labs"
                description="Verified diagnostic centers will appear here."
              />
            ) : (
              (labsData || []).map((lab) => (
                <Card key={lab.id} style={styles.facilityCard}>
                  <View style={styles.facilityTop}>
                    <View style={[styles.facilityIcon, { backgroundColor: colors.accentLight }]}>
                      <TestTube2 size={22} color={colors.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.facilityName}>{lab.name}</Text>
                      <Text style={styles.facilityAddress}>{lab.address || lab.city}</Text>
                    </View>
                    <Badge label="NABL Accredited" variant="success" />
                  </View>
                </Card>
              ))
            )}
          </>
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
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  categoryRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: 3,
    marginBottom: 10,
    gap: 4,
  },
  catBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: radii.sm,
    gap: 6,
  },
  catBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  catBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.mutedForeground,
  },
  catBtnTextActive: {
    color: colors.primary,
  },
  searchInput: {
    fontSize: 14,
  },
  pillsRow: {
    paddingBottom: 10,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.mutedForeground,
  },
  pillTextActive: {
    color: colors.primary,
  },
  listContent: {
    padding: 16,
    gap: 14,
  },
  doctorCard: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  doctorAvatarImg: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginRight: 12,
    backgroundColor: '#E6F7ED',
  },
  profileBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.sm,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  profileBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#047857',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.2)',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  headerInfo: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  docName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.sm,
    gap: 3,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
  },
  docSpecialty: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  expRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
    gap: 4,
  },
  expText: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 8,
    borderRadius: radii.sm,
    marginBottom: 12,
    gap: 6,
  },
  locationText: {
    fontSize: 12,
    color: colors.mutedForeground,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 10,
  },
  feeLabel: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  feeValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.foreground,
  },
  facilityCard: {
    padding: 16,
  },
  facilityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  facilityIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  facilityName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 2,
  },
  facilityAddress: {
    fontSize: 12,
    color: colors.mutedForeground,
  },
});
