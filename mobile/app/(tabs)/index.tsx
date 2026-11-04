import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  SafeAreaView,
  RefreshControl,
  TextInput,
  Image,
  ImageBackground,
  Animated,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Search,
  SlidersHorizontal,
  ArrowRight,
  User,
  Stethoscope,
  TestTube2,
  Pill,
  Calendar,
  ChevronRight,
  Shield,
  Sparkles,
  Plus,
  Building2,
  FileText,
  Star,
  CheckCircle2,
  Layers,
  Package,
  Heart,
  Activity,
  Settings,
  Home,
} from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { appointmentsApi } from '../../src/api/appointments';
import { AccountSettingsSheet } from '../../src/components/ui/AccountSettingsSheet';

const { width } = Dimensions.get('window');

// Interactive Spring-animated touchable wrapper
function AnimatedPressableCard({
  children,
  onPress,
  style,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: any;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 35,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 35,
      bounciness: 6,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={{ width: '100%' }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

// 4 Core Healthcare Services matching reference 2-column pastel card design
const HOME_SERVICE_CARDS = [
  {
    id: 'doctors',
    tag: 'Doctors',
    bg: '#E8F5A2', // Lemon-Lime (matches Tourism in reference)
    image: require('../../assets/images/doctor-amit-patel-hd.jpg'),
    prompt: 'Help me find a doctor or specialist...',
    meta: '1,200+ Active MDs',
    btnText: 'Book',
    route: '/doctors',
  },
  {
    id: 'hospitals',
    tag: 'Hospitals',
    bg: '#F7BD82', // Warm Peach (matches Cooking in reference)
    image: require('../../assets/images/hero-family-healthcare.jpg'),
    prompt: 'Locate 120+ accredited hospitals...',
    meta: '24/7 ICU Ready',
    btnText: 'Find',
    route: '/doctors',
  },
  {
    id: 'labs',
    tag: 'Lab Tests',
    bg: '#F1CCF5', // Soft Lilac/Pink (matches Sport in reference)
    image: require('../../assets/images/hero-lab-diagnostics.jpg'),
    prompt: 'Book blood test with 60-min pickup...',
    meta: 'NABL Certified',
    btnText: 'Book',
    route: '/labs',
  },
  {
    id: 'packages',
    tag: 'Packages',
    bg: '#9CE3AD', // Pastel Mint/Sage (matches Art in reference)
    image: require('../../assets/images/package-fullbody.jpg'),
    prompt: 'Explore full body checkup packages...',
    meta: '5 Packages • 55% OFF',
    btnText: 'View All',
    route: '/packages',
  },
];

function HomePastelCard({
  item,
  onPress,
}: {
  item: (typeof HOME_SERVICE_CARDS)[0];
  onPress: () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.965,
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
    <Animated.View style={[styles.gridCardWrapper, { transform: [{ scale: scaleAnim }] }]}>
      <Pressable
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[styles.gridCard, { backgroundColor: item.bg }]}
      >
        {/* Top Row: Floating White Pill Tag on Left + Cutout Circular Photo on Right */}
        <View style={styles.cardTopRow}>
          <View style={styles.whitePillTag}>
            <Text style={styles.whitePillText}>{item.tag}</Text>
          </View>

          <View style={styles.cutoutCircleWrap}>
            <Image
              source={item.image}
              style={styles.cutoutImg}
              resizeMode="cover"
            />
          </View>
        </View>

        {/* Bottom Area: Question/Prompt & Action */}
        <View style={styles.cardBottomArea}>
          <Text style={styles.cardPromptText} numberOfLines={2}>
            {item.prompt}
          </Text>

          <View style={styles.cardPriceActionRow}>
            <Text style={styles.cardMetaText}>{item.meta}</Text>

            <View style={styles.darkPillBtn}>
              <Text style={styles.darkPillBtnText}>{item.btnText}</Text>
              <ArrowRight size={10} color="#FFFFFF" strokeWidth={2.5} />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}



export default function HomeScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);

  // Fade-in animation on mount
  const fadeAnim = useRef(new Animated.Value(0)).current;
  // Looping pulse animation for 24/7 care badge and discount badge
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    }).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoop.start();

    return () => pulseLoop.stop();
  }, []);

  const {
    data: appointmentsData,
    isLoading: loadingAppointments,
    refetch: refetchAppointments,
  } = useQuery({
    queryKey: ['my-appointments-home'],
    queryFn: () => appointmentsApi.listMyAppointments(),
    enabled: isAuthenticated,
  });

  const nextUpcoming = appointmentsData?.appointments?.find(
    (a) => a.status === 'confirmed' || a.status === 'pending',
  );

  const displayName = user?.name ? user.name.split(' ')[0] : 'Sarah';

  const handleSearchSubmit = () => {
    if (searchQuery.trim()) {
      router.push({
        pathname: '/doctors',
        params: { q: searchQuery.trim() },
      });
    } else {
      router.push('/doctors');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <View style={styles.headerLeft}>
          <Text style={styles.greetingTitle}>Hey, {displayName}</Text>
          <Text style={styles.greetingSubtitle}>What is the plan for today?</Text>
        </View>

        <View style={styles.headerRightActions}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/(patient)')}
            style={styles.settingsBtn}
            accessibilityLabel="Home"
          >
            <Home size={20} color={colors.foreground} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/notifications')}
            style={styles.notificationBtn}
            accessibilityLabel="Notifications"
          >
            <Bell size={20} color={colors.foreground} />
            {isAuthenticated && <View style={styles.unreadDot} />}
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setAccountSheetOpen(true)}
            style={styles.settingsBtn}
            accessibilityLabel="Account and Settings"
          >
            <Settings size={20} color={colors.foreground} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loadingAppointments}
            onRefresh={() => refetchAppointments()}
            tintColor={colors.brandDark}
          />
        }
      >
        <Animated.View style={{ opacity: fadeAnim, gap: 16 }}>
          {/* Search Bar with Filter Icon */}
          <View style={styles.searchBarContainer}>
            <Search size={18} color="#9CA3AF" style={styles.searchIcon} />
            <TextInput
              placeholder="Search doctors, hospitals, lab tests..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearchSubmit}
              returnKeyType="search"
              style={styles.searchInput}
            />
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push('/doctors')}
              style={styles.filterBtn}
            >
              <SlidersHorizontal size={18} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          {/* Hero Banner with Doctor Cutout integrated into the periwinkle theme */}
          <View style={styles.heroBanner}>
            <View style={styles.heroBannerLeft}>
              <View style={styles.bannerBadge}>
                <Sparkles size={11} color="#0F172A" />
                <Text style={styles.bannerBadgeText}>24/7 Care Ready</Text>
              </View>

              <Text style={styles.bannerHeadline}>
                Consult a Doctor Online
              </Text>

              <Text style={styles.bannerSubtitle}>
                Get expert medical advice from board-certified doctors in 10 mins.
              </Text>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.bannerPillBtn}
                onPress={() => router.push('/doctors')}
              >
                <Text style={styles.bannerPillBtnText}>Book Consultation</Text>
                <ArrowRight size={12} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.heroBannerRight}>
              <Image
                source={require('../../assets/images/card-doctor-transparent.png')}
                style={styles.heroDoctorImage}
                resizeMode="contain"
              />
            </View>
          </View>

          {/* Section Heading matching reference screenshot */}
          <Text style={styles.sectionHeading}>How can I help you today?</Text>

          {/* 2x2 Grid of 4 Core Healthcare Services */}
          <View style={styles.cardsGrid}>
            {HOME_SERVICE_CARDS.map((item) => (
              <HomePastelCard
                key={item.id}
                item={item}
                onPress={() => router.push(item.route as any)}
              />
            ))}
          </View>

          {/* Dedicated "All Health Packages" Section with View All Option */}
          <View style={styles.packagesSectionHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={styles.sectionTitle}>Preventive Health Packages</Text>
              <View style={styles.saveBadgePill}>
                <Text style={styles.saveBadgeText}>SAVE 55%</Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/packages')}
              style={styles.viewAllBtn}
            >
              <Text style={styles.viewAllText}>View All (5) →</Text>
            </TouchableOpacity>
          </View>

          {/* Featured Wide Health Package Card in Reference Pastel Theme */}
          <AnimatedPressableCard
            onPress={() => router.push('/packages')}
            style={styles.featuredPackageCard}
          >
            <View style={styles.featuredPackageTop}>
              <View style={styles.whitePillTag}>
                <Text style={styles.whitePillText}>Full Body</Text>
              </View>
              <View style={styles.testsCountPill}>
                <Text style={styles.testsCountText}>64 Lab Tests</Text>
              </View>
            </View>

            <View style={styles.featuredPackageBody}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.featuredPackageTitle}>
                  Executive Full Body Screening
                </Text>
                <Text style={styles.featuredPackageDesc} numberOfLines={2}>
                  Complete hemogram, lipid panel, liver, kidney, HbA1c & doctor review.
                </Text>
                <View style={styles.featuredPriceRow}>
                  <Text style={styles.featuredPriceBold}>₹1,999</Text>
                  <Text style={styles.featuredMrp}>₹4,500</Text>
                  <Text style={styles.featuredDiscount}>55% OFF</Text>
                </View>
              </View>

              <View style={styles.featuredCutoutWrap}>
                <Image
                  source={require('../../assets/images/package-fullbody.jpg')}
                  style={styles.featuredCutoutImg}
                  resizeMode="cover"
                />
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.allPackagesCtaBtn}
              onPress={() => router.push('/packages')}
            >
              <Text style={styles.allPackagesCtaText}>
                View All Health Packages (5 Available)
              </Text>
              <ArrowRight size={13} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          </AnimatedPressableCard>

          {/* Upcoming Appointment */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Upcoming Appointment</Text>
            <TouchableOpacity onPress={() => router.push('/appointments')}>
              <Text style={styles.seeAllText}>See All →</Text>
            </TouchableOpacity>
          </View>

          <AnimatedPressableCard
            onPress={() => router.push('/doctor/054c0e14-8888-4bd9-9cc8-6ff59a1db075')}
            style={styles.upcomingCard}
          >
            <Image
              source={require('../../assets/images/card-doctor-transparent.png')}
              style={styles.upcomingDoctorAvatar}
            />
            <View style={styles.upcomingInfo}>
              <Text style={styles.upcomingDocName}>
                {nextUpcoming?.doctor?.name || 'Dr. Michael Chen'}
              </Text>
              <Text style={styles.upcomingDocSpec}>Cardiologist</Text>
              <View style={styles.upcomingDateRow}>
                <Calendar size={13} color="#6B7280" />
                <Text style={styles.upcomingDateText}>
                  {nextUpcoming ? `${nextUpcoming.date} • ${nextUpcoming.timeSlot}` : 'Tue, Apr 29 • 10:30 AM'}
                </Text>
              </View>
            </View>

            <View style={styles.upcomingRight}>
              <View style={styles.confirmedBadge}>
                <Text style={styles.confirmedText}>Confirmed</Text>
              </View>
              <ChevronRight size={18} color="#9CA3AF" />
            </View>
          </AnimatedPressableCard>
        </Animated.View>
      </ScrollView>

      <AccountSettingsSheet
        visible={accountSheetOpen}
        onClose={() => setAccountSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAF9',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerLeft: {
    flex: 1,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greetingTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  greetingSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  notificationBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 110,
  },
  // Search Bar
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 50,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    height: '100%',
  },
  filterBtn: {
    padding: 6,
  },
  // Hero Banner (styled like the reference lavender/periwinkle banner)
  // Hero Banner with integrated doctor cutout image
  heroBanner: {
    backgroundColor: '#D6DEFF',
    borderRadius: 26,
    paddingLeft: 18,
    paddingTop: 16,
    paddingBottom: 16,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 4,
  },
  heroBannerLeft: {
    flex: 1.25,
    justifyContent: 'center',
  },
  heroBannerRight: {
    flex: 0.85,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: 155,
  },
  heroDoctorImage: {
    width: 135,
    height: 155,
  },
  bannerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
    alignSelf: 'flex-start',
    marginBottom: 10,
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
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 23,
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 16,
    marginBottom: 12,
  },
  bannerPillBtn: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bannerPillBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  // Section Heading matching "How can I help you today?"
  sectionHeading: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
    marginTop: 18,
    marginBottom: 12,
  },

  // 2-Column Grid matching reference cards
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  gridCardWrapper: {
    width: '48.3%',
  },
  gridCard: {
    borderRadius: 24,
    padding: 13,
    minHeight: 215,
    justifyContent: 'space-between',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  whitePillTag: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  whitePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E293B',
  },
  cutoutCircleWrap: {
    width: 66,
    height: 66,
    borderRadius: 33,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  cutoutImg: {
    width: '100%',
    height: '100%',
  },
  cardBottomArea: {
    marginTop: 'auto',
  },
  cardPromptText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#1E293B',
    lineHeight: 17,
    marginBottom: 10,
  },
  cardPriceActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardMetaText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  darkPillBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  darkPillBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // Preventive Health Packages Section
  packagesSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 8,
  },
  saveBadgePill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  saveBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#047857',
  },
  viewAllBtn: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#047857',
  },
  featuredPackageCard: {
    backgroundColor: '#E8F5A2', // Lemon-Lime pastel matching theme
    borderRadius: 24,
    padding: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 6,
  },
  featuredPackageTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  testsCountPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  testsCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  featuredPackageBody: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featuredPackageTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  featuredPackageDesc: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 16,
    marginBottom: 8,
  },
  featuredPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  featuredPriceBold: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  featuredMrp: {
    fontSize: 12,
    color: '#64748B',
    textDecorationLine: 'line-through',
  },
  featuredDiscount: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  featuredCutoutWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  featuredCutoutImg: {
    width: '100%',
    height: '100%',
  },
  allPackagesCtaBtn: {
    backgroundColor: '#1E293B',
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  allPackagesCtaText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },

  // Upcoming Appointment
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#047857',
  },
  upcomingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 8,
  },
  upcomingDoctorAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
    backgroundColor: '#E6F7ED',
  },
  upcomingInfo: {
    flex: 1,
  },
  upcomingDocName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  upcomingDocSpec: {
    fontSize: 12,
    color: '#047857',
    fontWeight: '600',
    marginBottom: 4,
  },
  upcomingDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  upcomingDateText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  upcomingRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  confirmedBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  confirmedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
});
