import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  TestTube2,
  Search,
  CheckCircle2,
  Clock,
  Home,
  Building,
  Calendar,
  X,
  FileCheck,
} from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { colors, radii } from '../../src/theme/colors';
import { labsApi } from '../../src/api/labs';
import { useAuthStore } from '../../src/store/authStore';
import { LabTest, LabBooking } from '../../src/types';

export default function LabsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'catalog' | 'myBookings'>('catalog');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [bookingTest, setBookingTest] = useState<LabTest | null>(null);

  // Booking Form State
  const [collectionType, setCollectionType] = useState<'home' | 'lab'>('home');
  const [address, setAddress] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState<LabBooking | null>(null);

  // Live Query: Test Catalog
  const { data: catalogData, isLoading: loadingCatalog, refetch: refetchCatalog } = useQuery({
    queryKey: ['lab-catalog', selectedCategory],
    queryFn: () =>
      labsApi.listCatalog({
        category: selectedCategory === 'All' ? undefined : selectedCategory,
      }),
  });

  // Live Query: Patient's Lab Bookings
  const { data: bookingsData, isLoading: loadingBookings, refetch: refetchBookings } = useQuery({
    queryKey: ['my-lab-bookings'],
    queryFn: () => labsApi.listMyBookings(),
    enabled: isAuthenticated && activeTab === 'myBookings',
  });

  const tests = catalogData?.tests || [];
  const bookings = bookingsData?.bookings || [];

  const filteredTests = tests.filter((t) => {
    if (!search.trim()) return true;
    return t.name.toLowerCase().includes(search.toLowerCase()) || t.category.toLowerCase().includes(search.toLowerCase());
  });

  // Booking Mutation
  const bookMutation = useMutation({
    mutationFn: (payload: { testId: string; collectionType: 'home' | 'lab'; address?: string; date: string }) =>
      labsApi.createBooking(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['my-lab-bookings'] });
      setBookingSuccess(data.booking);
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Failed to submit lab booking.');
    },
  });

  const handleConfirmBooking = () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    if (!bookingTest) return;

    bookMutation.mutate({
      testId: bookingTest.id,
      collectionType,
      address: collectionType === 'home' ? address : undefined,
      date: new Date().toISOString().split('T')[0],
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Diagnostic Labs & Tests</Text>
      </View>

      <View style={styles.tabsHeader}>
        <TouchableOpacity
          onPress={() => setActiveTab('catalog')}
          style={[styles.tabButton, activeTab === 'catalog' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabText, activeTab === 'catalog' && styles.tabTextActive]}>
            Test Catalog
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('myBookings')}
          style={[styles.tabButton, activeTab === 'myBookings' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabText, activeTab === 'myBookings' && styles.tabTextActive]}>
            My Lab Bookings
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'catalog' ? (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={loadingCatalog} onRefresh={refetchCatalog} tintColor={colors.primary} />}
          showsVerticalScrollIndicator={false}
        >
          <Input
            placeholder="Search test name, organ or pathology..."
            value={search}
            onChangeText={setSearch}
            leftIcon={<Search size={18} color={colors.mutedForeground} />}
            style={{ marginBottom: 12 }}
          />

          {loadingCatalog ? (
            <View style={{ gap: 12 }}>
              <Skeleton height={110} borderRadius={radii.lg} />
              <Skeleton height={110} borderRadius={radii.lg} />
            </View>
          ) : filteredTests.length === 0 ? (
            <EmptyState
              icon={<TestTube2 size={36} color={colors.mutedForeground} />}
              title="No tests found"
              description="Diagnostic tests matching your inquiry will appear here."
            />
          ) : (
            filteredTests.map((test) => (
              <Card key={test.id} style={styles.testCard}>
                <View style={styles.testTop}>
                  <View style={styles.testInfo}>
                    <Text style={styles.testName}>{test.name}</Text>
                    <Text style={styles.testCategory}>{test.category} Pathology</Text>
                  </View>
                  <Text style={styles.testPrice}>₹{test.price}</Text>
                </View>

                <View style={styles.testMetaRow}>
                  {test.sampleType && (
                    <Badge label={`Sample: ${test.sampleType}`} variant="neutral" />
                  )}
                  {test.fastingRequired && (
                    <Badge label="Fasting Required" variant="warning" />
                  )}
                  {test.tatHours && (
                    <Badge label={`${test.tatHours}h TAT`} variant="info" />
                  )}
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.accreditedText}>NABL & ISO Certified Labs</Text>
                  <Button
                    title="Book Test"
                    size="sm"
                    onPress={() => setBookingTest(test)}
                    icon={<TestTube2 size={13} color="#FFF" />}
                  />
                </View>
              </Card>
            ))
          )}
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={loadingBookings} onRefresh={refetchBookings} tintColor={colors.primary} />}
          showsVerticalScrollIndicator={false}
        >
          {!isAuthenticated ? (
            <EmptyState
              icon={<TestTube2 size={36} color={colors.mutedForeground} />}
              title="Sign in to view lab bookings"
              description="Access your diagnostic sample statuses and downloadable digital reports."
              actionTitle="Sign In"
              onAction={() => router.push('/(auth)/login')}
            />
          ) : loadingBookings ? (
            <View style={{ gap: 12 }}>
              <Skeleton height={110} borderRadius={radii.lg} />
            </View>
          ) : bookings.length === 0 ? (
            <EmptyState
              icon={<TestTube2 size={36} color={colors.mutedForeground} />}
              title="No lab bookings yet"
              description="Book diagnostic blood tests or full-body profiles from verified centers."
              actionTitle="Browse Catalog"
              onAction={() => setActiveTab('catalog')}
            />
          ) : (
            bookings.map((b) => (
              <Card key={b.id} style={styles.bookingCard}>
                <View style={styles.bookingTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bookingTitle}>{b.test?.name || 'Diagnostic Lab Test'}</Text>
                    <Text style={styles.bookingDate}>{b.bookingDate} • {b.collectionType.toUpperCase()} COLLECTION</Text>
                  </View>
                  <Badge
                    label={b.status.replace('_', ' ')}
                    variant={b.status === 'completed' ? 'success' : 'warning'}
                  />
                </View>

                {b.resultSummary && (
                  <View style={styles.resultsBox}>
                    <Text style={styles.resultsLabel}>Clinical Findings:</Text>
                    <Text style={styles.resultsText}>{b.resultSummary}</Text>
                  </View>
                )}
              </Card>
            ))
          )}
        </ScrollView>
      )}

      {/* Book Lab Test Modal */}
      <Modal visible={!!bookingTest} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Book {bookingTest?.name}</Text>
                <Text style={styles.modalSubtitle}>NABL verified sample collection</Text>
              </View>
              <TouchableOpacity onPress={() => { setBookingTest(null); setBookingSuccess(null); }}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            {bookingSuccess ? (
              <View style={styles.bookingSuccessBox}>
                <CheckCircle2 size={40} color={colors.primary} style={{ marginBottom: 10 }} />
                <Text style={styles.successHeading}>Lab Order Confirmed!</Text>
                <Text style={styles.successDetails}>
                  Order #{bookingSuccess.id.slice(0, 8).toUpperCase()} for {bookingTest?.name} is registered. A phlebotomist will contact you for sample collection.
                </Text>
                <Button
                  title="Done"
                  size="sm"
                  onPress={() => { setBookingTest(null); setBookingSuccess(null); setActiveTab('myBookings'); }}
                  style={{ marginTop: 16 }}
                />
              </View>
            ) : (
              <>
                <Text style={styles.formSectionLabel}>Collection Method</Text>
                <View style={styles.collectionRow}>
                  <TouchableOpacity
                    onPress={() => setCollectionType('home')}
                    style={[styles.collectBtn, collectionType === 'home' && styles.collectBtnActive]}
                  >
                    <Home size={16} color={collectionType === 'home' ? colors.primary : colors.mutedForeground} />
                    <Text style={[styles.collectText, collectionType === 'home' && styles.collectTextActive]}>
                      Home Pickup
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setCollectionType('lab')}
                    style={[styles.collectBtn, collectionType === 'lab' && styles.collectBtnActive]}
                  >
                    <Building size={16} color={collectionType === 'lab' ? colors.primary : colors.mutedForeground} />
                    <Text style={[styles.collectText, collectionType === 'lab' && styles.collectTextActive]}>
                      Visit Lab Center
                    </Text>
                  </TouchableOpacity>
                </View>

                {collectionType === 'home' && (
                  <Input
                    label="Home Address for Phlebotomist"
                    placeholder="Enter complete address, landmark, and pincode"
                    value={address}
                    onChangeText={setAddress}
                    multiline
                    numberOfLines={2}
                    style={{ minHeight: 50 }}
                  />
                )}

                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Total Test Fee</Text>
                  <Text style={styles.priceVal}>₹{bookingTest?.price}</Text>
                </View>

                <Button
                  title="Confirm Lab Order"
                  onPress={handleConfirmBooking}
                  loading={bookMutation.isPending}
                  style={{ marginTop: 12 }}
                />
              </>
            )}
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
    paddingBottom: 32,
  },
  testCard: {
    padding: 16,
  },
  testTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  testInfo: {
    flex: 1,
  },
  testName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  testCategory: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  testPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.foreground,
  },
  testMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 10,
  },
  accreditedText: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  bookingCard: {
    padding: 16,
  },
  bookingTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bookingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  bookingDate: {
    fontSize: 11,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  resultsBox: {
    backgroundColor: colors.surfaceAlt,
    padding: 10,
    borderRadius: radii.sm,
    marginTop: 10,
  },
  resultsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  resultsText: {
    fontSize: 12,
    color: colors.foreground,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  formSectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.foreground,
    marginBottom: 8,
  },
  collectionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  collectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 6,
  },
  collectBtnActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  collectText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.mutedForeground,
  },
  collectTextActive: {
    color: colors.primary,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    marginTop: 8,
  },
  priceLabel: {
    fontSize: 13,
    color: colors.mutedForeground,
  },
  priceVal: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.foreground,
  },
  bookingSuccessBox: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  successHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 6,
  },
  successDetails: {
    fontSize: 13,
    color: colors.foreground,
    textAlign: 'center',
    lineHeight: 18,
  },
});
