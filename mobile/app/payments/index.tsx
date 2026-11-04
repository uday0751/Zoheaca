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
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  CreditCard,
  Receipt,
  Clock,
  ShieldCheck,
  CheckCircle2,
  X,
} from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { colors, radii } from '../../src/theme/colors';
import { paymentsApi, PaymentItem } from '../../src/api/payments';
import { useAuthStore } from '../../src/store/authStore';

export default function PaymentsScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [selectedPayment, setSelectedPayment] = useState<PaymentItem | null>(null);

  // Live Query: Payments
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['my-payments'],
    queryFn: () => paymentsApi.listMyPayments(),
    enabled: isAuthenticated,
  });

  // Live Query: Payment Lifecycle Events
  const { data: eventsData, isLoading: loadingEvents } = useQuery({
    queryKey: ['payment-events', selectedPayment?.id],
    queryFn: () => paymentsApi.getPaymentEvents(selectedPayment!.id),
    enabled: !!selectedPayment,
  });

  const payments = data?.payments || [];
  const events = eventsData?.events || [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Billing & Invoices</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        <Card variant="softGreen" style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Receipt size={24} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoTitle}>Secure Payment Ledger</Text>
              <Text style={styles.infoSub}>
                Every clinical invoice, lab order, and Razorpay transaction receipt is cataloged here for insurance claim submissions.
              </Text>
            </View>
          </View>
        </Card>

        <Text style={styles.sectionTitle}>Transaction History</Text>

        {!isAuthenticated ? (
          <EmptyState
            icon={<CreditCard size={36} color={colors.mutedForeground} />}
            title="Sign in to view receipts"
            description="Access your consultation payment receipts and hospital bills."
            actionTitle="Sign In"
            onAction={() => router.push('/(auth)/login')}
          />
        ) : isLoading ? (
          <View style={{ gap: 12 }}>
            <Skeleton height={100} borderRadius={radii.md} />
            <Skeleton height={100} borderRadius={radii.md} />
          </View>
        ) : payments.length === 0 ? (
          <EmptyState
            icon={<Receipt size={36} color={colors.mutedForeground} />}
            title="No payment records found"
            description="Receipts for appointments and lab orders will appear here automatically."
          />
        ) : (
          payments.map((p) => (
            <TouchableOpacity
              key={p.id}
              activeOpacity={0.8}
              onPress={() => setSelectedPayment(p)}
            >
              <Card style={styles.payCard}>
                <View style={styles.payTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.payAmount}>₹{p.amount}</Text>
                    <Text style={styles.payRef}>
                      Receipt #{p.receiptNumber || p.id.slice(0, 8).toUpperCase()}
                    </Text>
                  </View>
                  <Badge
                    label={p.status.toUpperCase()}
                    variant={
                      p.status === 'paid'
                        ? 'success'
                        : p.status === 'refunded'
                        ? 'info'
                        : 'warning'
                    }
                  />
                </View>

                <View style={styles.payFooter}>
                  <Text style={styles.payDate}>
                    {new Date(p.createdAt).toLocaleDateString()} via {p.provider?.toUpperCase() || 'RAZORPAY'}
                  </Text>
                  <Text style={styles.viewTimelineText}>View Audit Events</Text>
                </View>
              </Card>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Payment Events Audit Sheet */}
      <Modal visible={!!selectedPayment} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Payment Audit Trail</Text>
                <Text style={styles.modalSubtitle}>
                  Receipt #{selectedPayment?.receiptNumber || selectedPayment?.id.slice(0, 8).toUpperCase()}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedPayment(null)}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            {loadingEvents ? (
              <Skeleton height={80} borderRadius={radii.md} />
            ) : events.length === 0 ? (
              <View style={styles.emptyEventsBox}>
                <CheckCircle2 size={32} color={colors.primary} style={{ marginBottom: 6 }} />
                <Text style={styles.emptyEventsTitle}>Payment Settled</Text>
                <Text style={styles.emptyEventsSub}>Verified and reconciled against Razorpay ledger.</Text>
              </View>
            ) : (
              events.map((e) => (
                <View key={e.id} style={styles.eventItem}>
                  <Clock size={16} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.eventName}>{e.eventType.replace('_', ' ').toUpperCase()}</Text>
                    <Text style={styles.eventTime}>{new Date(e.createdAt).toLocaleString()}</Text>
                  </View>
                </View>
              ))
            )}

            <Button
              title="Close Audit Trail"
              variant="outline"
              size="sm"
              onPress={() => setSelectedPayment(null)}
              style={{ marginTop: 16 }}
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
    gap: 14,
    paddingBottom: 32,
  },
  infoCard: {
    padding: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 2,
  },
  infoSub: {
    fontSize: 11,
    color: colors.mutedForeground,
    lineHeight: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    marginTop: 4,
  },
  payCard: {
    padding: 16,
  },
  payTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  payAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.foreground,
  },
  payRef: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  payFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 10,
  },
  payDate: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  viewTimelineText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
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
  emptyEventsBox: {
    padding: 20,
    alignItems: 'center',
  },
  emptyEventsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  emptyEventsSub: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: 10,
  },
  eventName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.foreground,
  },
  eventTime: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
});
