import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  SafeAreaView,
  RefreshControl,
  Modal,
  Animated,
  Image,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Package,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Activity,
  Heart,
  Home,
} from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { colors, radii } from '../../src/theme/colors';
import { packagesApi, PackageBooking } from '../../src/api/packages';
import { useAuthStore } from '../../src/store/authStore';
import { HealthPackage } from '../../src/types';

const DEFAULT_PACKAGES: HealthPackage[] = [
  {
    id: 'pkg_exec_full',
    name: 'Executive Full Body Checkup',
    description: 'Complete hemogram, lipid panel, liver, kidney, HbA1c & Vitamin D3/B12.',
    price: 1999,
    originalPrice: 4500,
    testCount: 64,
    category: 'full_body',
    features: ['64 Lab Tests', 'Free Home Sample Pickup', 'Doctor Consultation Review', 'Smart Report in 24h'],
  },
  {
    id: 'pkg_cardiac_adv',
    name: 'Advanced Cardiac Screening',
    description: 'Lipid profile, hs-CRP, cardiac enzymes, ECG review & cardiologist review.',
    price: 2499,
    originalPrice: 5200,
    testCount: 48,
    category: 'cardiac',
    features: ['48 Cardiac Tests', 'Lipid & hs-CRP Panel', 'ECG Cardiologist Review', 'Dietary Guidance'],
  },
  {
    id: 'pkg_diabetes_thyroid',
    name: 'Diabetes & Thyroid Profile',
    description: 'HbA1c, fasting glucose, complete thyroid (TSH, T3, T4) & renal check.',
    price: 1299,
    originalPrice: 2800,
    testCount: 36,
    category: 'diabetes',
    features: ['36 Blood Tests', 'HbA1c & Fasting Glucose', 'Complete Thyroid TSH/T3/T4', 'Diabetic Diet Chart'],
  },
  {
    id: 'pkg_women_wellness',
    name: 'Women’s Comprehensive Wellness',
    description: 'Hormonal balance (FSH, LH), iron deficiency profile, thyroid & calcium.',
    price: 2199,
    originalPrice: 4800,
    testCount: 52,
    category: 'women',
    features: ['52 Tests', 'Hormonal & Thyroid Balance', 'Iron & Calcium Profile', 'Gynecologist Consult'],
  },
  {
    id: 'pkg_senior_care',
    name: 'Senior Citizen Vital Care',
    description: 'Tailored geriatric checkup: joint health, liver & kidney, cardiac risk.',
    price: 2799,
    originalPrice: 6000,
    testCount: 70,
    category: 'senior',
    features: ['70 Vital Tests', 'Bone & Joint Markers', 'Liver & Renal Health', 'Geriatric Specialist Review'],
  },
];

const PACKAGE_THEMES: Record<
  string,
  {
    tag: string;
    bg: string;
    image: any;
    prompt: string;
  }
> = {
  pkg_exec_full: {
    tag: 'Full Body',
    bg: '#E8F5A2', // Pastel Lemon/Lime (like Tourism)
    image: require('../../assets/images/package-fullbody.jpg'),
    prompt: 'Check complete body vitals, organs & HbA1c...',
  },
  pkg_cardiac_adv: {
    tag: 'Cardiac',
    bg: '#F7BD82', // Pastel Warm Peach (like Cooking)
    image: require('../../assets/images/hero-health-packages.jpg'),
    prompt: 'Screen lipid profile & cardiologist review...',
  },
  pkg_diabetes_thyroid: {
    tag: 'Diabetes',
    bg: '#F1CCF5', // Pastel Lilac/Pink (like Sport)
    image: require('../../assets/images/hero-lab-diagnostics.jpg'),
    prompt: 'Track HbA1c, fasting glucose & thyroid...',
  },
  pkg_women_wellness: {
    tag: "Women's",
    bg: '#9CE3AD', // Pastel Mint/Sage (like Art)
    image: require('../../assets/images/hero-family-healthcare.jpg'),
    prompt: 'Hormonal balance, iron & bone vitality...',
  },
  pkg_senior_care: {
    tag: 'Senior Care',
    bg: '#A7D8F5', // Pastel Sky Blue
    image: require('../../assets/images/doctor-sarah-johnson.jpg'),
    prompt: 'Geriatric health, joint mobility & kidneys...',
  },
};

function PastelStackedCard({
  pkg,
  discount,
  onBook,
  isBooking,
}: {
  pkg: HealthPackage;
  discount: string;
  onBook: (pkg: HealthPackage) => void;
  isBooking: boolean;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const theme = PACKAGE_THEMES[pkg.id] || PACKAGE_THEMES.pkg_exec_full;
  const savings = pkg.originalPrice ? pkg.originalPrice - pkg.price : 0;

  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.985,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }], width: '100%' }}>
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[styles.stackedCard, { backgroundColor: theme.bg }]}
      >
        {/* Top Header Row: Pill Tags on left + Large Circular Photo on right */}
        <View style={styles.cardTopRow}>
          <View style={styles.badgeGroup}>
            <View style={styles.whitePillTag}>
              <Text style={styles.whitePillText}>{theme.tag}</Text>
            </View>
            <View style={styles.discountBadge}>
              <Text style={styles.discountBadgeText}>{discount}</Text>
            </View>
            <View style={styles.testsBadge}>
              <Sparkles size={11} color="#0F172A" />
              <Text style={styles.testsBadgeText}>{pkg.testCount || 60}+ Lab Tests</Text>
            </View>
          </View>

          <View style={styles.cutoutCircleWrap}>
            <Image
              source={theme.image}
              style={styles.cutoutImg}
              resizeMode="cover"
            />
          </View>
        </View>

        {/* Card Body: Package Title & Prompt */}
        <View style={styles.cardBodyArea}>
          <Text style={styles.cardPackageName}>{pkg.name}</Text>
          <Text style={styles.cardPromptText} numberOfLines={2}>
            {theme.prompt}
          </Text>

          {/* Key Tests Chips */}
          {pkg.features && pkg.features.length > 0 && (
            <View style={styles.featuresRow}>
              {pkg.features.slice(0, 3).map((feat, i) => (
                <View key={i} style={styles.featureChip}>
                  <Text style={styles.featureChipText}>{feat}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Bottom Area: Pricing & CTA Action */}
        <View style={styles.cardBottomArea}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text style={styles.cardPriceBold}>
                ₹{pkg.price.toLocaleString('en-IN')}
              </Text>
              {pkg.originalPrice && (
                <Text style={styles.cardMrpMuted}>
                  ₹{pkg.originalPrice.toLocaleString('en-IN')}
                </Text>
              )}
            </View>
            {savings > 0 && (
              <Text style={styles.cardSavingsText}>Save ₹{savings.toLocaleString('en-IN')}</Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.darkPillBtn}
            onPress={() => onBook(pkg)}
            disabled={isBooking}
            activeOpacity={0.85}
          >
            <Text style={styles.darkPillBtnText}>
              {isBooking ? 'Booking...' : 'Book Checkup'}
            </Text>
            <ArrowRight size={13} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function PackagesScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'catalog' | 'myBookings'>('catalog');
  const [successBooking, setSuccessBooking] = useState<PackageBooking | null>(null);

  // Live Query: Packages Catalog
  const { data: catalogData, isLoading: loadingCatalog, refetch: refetchCatalog } = useQuery({
    queryKey: ['packages-catalog'],
    queryFn: () => packagesApi.listPackages(),
  });

  // Live Query: Patient's Package Bookings
  const { data: myBookingsData, isLoading: loadingMyBookings, refetch: refetchMyBookings } = useQuery({
    queryKey: ['my-package-bookings'],
    queryFn: () => packagesApi.listMyBookings(),
    enabled: isAuthenticated && activeTab === 'myBookings',
  });

  const rawPackages = catalogData?.packages || [];
  const packages = rawPackages.length > 0 ? rawPackages : DEFAULT_PACKAGES;
  const bookings = myBookingsData?.bookings || [];

  // Book Package Mutation
  const bookMutation = useMutation({
    mutationFn: (packageId: string) => packagesApi.bookPackage(packageId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['my-package-bookings'] });
      setSuccessBooking(data.booking);
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Failed to book health package.');
    },
  });

  const handleBook = (pkg: HealthPackage) => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    bookMutation.mutate(pkg.id);
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerLeftGroup}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn} accessibilityLabel="Back to Home">
            <ArrowLeft size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Full Body Health Packages</Text>
        </View>

        <TouchableOpacity
          onPress={() => router.replace('/(tabs)')}
          style={styles.homeBtn}
          accessibilityLabel="Home Screen"
        >
          <Home size={18} color={colors.foreground} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabsHeader}>
        <TouchableOpacity
          onPress={() => setActiveTab('catalog')}
          style={[styles.tabButton, activeTab === 'catalog' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabText, activeTab === 'catalog' && styles.tabTextActive]}>
            Checkup Packages
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('myBookings')}
          style={[styles.tabButton, activeTab === 'myBookings' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabText, activeTab === 'myBookings' && styles.tabTextActive]}>
            My Booked Packages
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'catalog' ? (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={loadingCatalog} onRefresh={refetchCatalog} tintColor={colors.primary} />}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Banner (styled like the reference lavender banner) */}
          <View style={styles.heroBanner}>
            <View style={styles.bannerTopRow}>
              <View>
                <Text style={styles.bannerGreeting}>
                  Hey, {user?.name ? user.name.split(' ')[0] : 'Alex'}
                </Text>
                <Text style={styles.bannerSubtitle}>What is the plan for today?</Text>
              </View>
              <View style={styles.bannerBadge}>
                <Sparkles size={11} color="#0F172A" />
                <Text style={styles.bannerBadgeText}>NABL Accredited</Text>
              </View>
            </View>

            <Text style={styles.bannerHeadline}>
              Design your perfect daily routine with elite health checkups
            </Text>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.bannerPillBtn}
              onPress={() => packages[0] && handleBook(packages[0])}
            >
              <Text style={styles.bannerPillBtnText}>Unlock full body screening</Text>
            </TouchableOpacity>
          </View>

          {/* Section Heading matching reference screenshot */}
          <Text style={styles.sectionHeading}>How can I help you today?</Text>

          {loadingCatalog ? (
            <View style={{ gap: 14 }}>
              <Skeleton height={160} borderRadius={radii.lg} />
              <Skeleton height={160} borderRadius={radii.lg} />
            </View>
          ) : packages.length === 0 ? (
            <EmptyState
              icon={<Package size={36} color={colors.mutedForeground} />}
              title="No packages currently available"
              description="Preventive health checkup packages will appear here."
            />
          ) : (
            <View style={styles.cardsStack}>
              {packages.map((pkg, index) => {
                const discount =
                  pkg.id === 'pkg_exec_full'
                    ? '55% OFF'
                    : pkg.originalPrice
                    ? `${Math.round(((pkg.originalPrice - pkg.price) / pkg.originalPrice) * 100)}% OFF`
                    : '50% OFF';

                return (
                  <View
                    key={pkg.id}
                    style={[
                      styles.stackedCardWrapper,
                      Platform.OS === 'web'
                        ? ({
                            position: 'sticky',
                            top: 64 + index * 26,
                            zIndex: index + 1,
                            boxShadow: '0 -2px 12px rgba(15, 23, 42, 0.05), 0 14px 30px rgba(15, 23, 42, 0.14)',
                            transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                          } as any)
                        : {},
                    ]}
                  >
                    <PastelStackedCard
                      pkg={pkg}
                      discount={discount}
                      onBook={handleBook}
                      isBooking={bookMutation.isPending}
                    />
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={loadingMyBookings} onRefresh={refetchMyBookings} tintColor={colors.primary} />}
          showsVerticalScrollIndicator={false}
        >
          {!isAuthenticated ? (
            <EmptyState
              icon={<Package size={36} color={colors.mutedForeground} />}
              title="Sign in to view bookings"
              description="Your preventive package registrations are secured in your account."
              actionTitle="Sign In"
              onAction={() => router.push('/(auth)/login')}
            />
          ) : loadingMyBookings ? (
            <Skeleton height={120} borderRadius={radii.lg} />
          ) : bookings.length === 0 ? (
            <EmptyState
              icon={<Package size={36} color={colors.mutedForeground} />}
              title="No packages booked"
              description="Book full body checkup packages for you and your family."
              actionTitle="View Packages"
              onAction={() => setActiveTab('catalog')}
            />
          ) : (
            bookings.map((b) => (
              <Card key={b.id} style={styles.bookedCard}>
                <View style={styles.bookedRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bookedTitle}>{b.package?.name || 'Full Body Checkup Package'}</Text>
                    <Text style={styles.bookedDate}>Booked on {new Date(b.createdAt).toLocaleDateString()}</Text>
                  </View>
                  <Badge label={b.status.toUpperCase()} variant="success" />
                </View>
              </Card>
            ))
          )}
        </ScrollView>
      )}

      {/* Booking Confirmation Dialog */}
      <Modal visible={!!successBooking} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.successDialog}>
            <CheckCircle2 size={44} color={colors.primary} style={{ marginBottom: 10 }} />
            <Text style={styles.dialogTitle}>Package Booked Successfully!</Text>
            <Text style={styles.dialogSubtitle}>
              Order reference #{successBooking?.id.slice(0, 8).toUpperCase()} has been confirmed. Our diagnostics team will contact you to confirm sample pickup.
            </Text>
            <Button
              title="View In My Packages"
              onPress={() => {
                setSuccessBooking(null);
                setActiveTab('myBookings');
              }}
              style={{ width: '100%', marginTop: 14 }}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    backgroundColor: '#FFFFFF',
  },
  headerLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  homeBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.foreground,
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
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 280,
  },
  // Top Banner (Reference Style)
  heroBanner: {
    backgroundColor: '#D6DEFF',
    borderRadius: 24,
    padding: 18,
    marginBottom: 4,
  },
  bannerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bannerGreeting: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
  },
  bannerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  bannerBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  bannerHeadline: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginVertical: 14,
    lineHeight: 22,
  },
  bannerPillBtn: {
    backgroundColor: '#1E293B',
    borderRadius: 22,
    paddingVertical: 10,
    alignItems: 'center',
  },
  bannerPillBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },

  // Section Heading
  sectionHeading: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
    marginTop: 18,
    marginBottom: 14,
  },

  // Stacked Cards Container & Overlap Animation
  cardsStack: {
    width: '100%',
  },
  stackedCardWrapper: {
    width: '100%',
    marginBottom: 20,
    borderRadius: 28,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
  stackedCard: {
    borderRadius: 28,
    padding: 20,
    minHeight: 245,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.75)',
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
    paddingRight: 10,
  },
  whitePillTag: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  whitePillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  discountBadge: {
    backgroundColor: '#047857',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
  },
  discountBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  testsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
  },
  testsBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  cutoutCircleWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  cutoutImg: {
    width: '100%',
    height: '100%',
  },
  cardBodyArea: {
    marginVertical: 8,
  },
  cardPackageName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  cardPromptText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    lineHeight: 18,
    marginBottom: 8,
  },
  featuresRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  featureChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  featureChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E293B',
  },
  cardBottomArea: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.06)',
  },
  cardPriceBold: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
  },
  cardMrpMuted: {
    fontSize: 13,
    color: '#64748B',
    textDecorationLine: 'line-through',
    fontWeight: '500',
  },
  cardSavingsText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
    marginTop: 2,
  },
  darkPillBtn: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  darkPillBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bookedCard: {
    padding: 16,
  },
  bookedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookedTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  bookedDate: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successDialog: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.lg,
    padding: 24,
    alignItems: 'center',
    width: '100%',
  },
  dialogTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 6,
  },
  dialogSubtitle: {
    fontSize: 13,
    color: colors.foreground,
    textAlign: 'center',
    lineHeight: 18,
  },
});
