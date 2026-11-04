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
  HelpCircle,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  X,
  Send,
} from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { colors, radii } from '../../src/theme/colors';
import { supportApi, SupportTicket } from '../../src/api/support';
import { useAuthStore } from '../../src/store/authStore';

const FAQS = [
  {
    q: 'How does atomic slot booking work?',
    a: 'When you select an appointment slot, our PostgreSQL transaction engine immediately locks that slot to prevent double-booking. Your slot is guaranteed once confirmed.',
  },
  {
    q: 'Are my medical records private and encrypted?',
    a: 'Yes. All prescriptions, lab reports, and imaging scans are encrypted and strictly controlled by you. Doctors can only decrypt your records if you grant temporary access.',
  },
  {
    q: 'How do home sample collections for lab tests work?',
    a: 'Once you book a test with Home Collection, a certified phlebotomist from an accredited NABL lab visits your registered address at the scheduled time with cold-chain packaging.',
  },
  {
    q: 'Can I cancel or reschedule my appointment?',
    a: 'Yes. You can cancel or reschedule any upcoming visit directly from the My Appointments tab before the appointment start time.',
  },
];

export default function SupportScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuthStore();

  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [ticketSuccess, setTicketSuccess] = useState<string | null>(null);

  // Live Query: Patient's Tickets
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['my-support-tickets'],
    queryFn: () => supportApi.listMyTickets(),
    enabled: isAuthenticated,
  });

  const tickets = data?.tickets || [];

  // Submit Ticket Mutation
  const ticketMutation = useMutation({
    mutationFn: () =>
      supportApi.createTicket({
        name: user?.name || 'Zoheaca Patient',
        email: user?.email || 'patient@zoheaca.com',
        subject: subject.trim(),
        message: message.trim(),
        category: 'clinical_assistance',
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['my-support-tickets'] });
      setTicketSuccess(`Ticket #${res.ticket.id.slice(0, 8).toUpperCase()} created. Support team will respond shortly.`);
      setSubject('');
      setMessage('');
      setTimeout(() => {
        setTicketSuccess(null);
        setShowTicketModal(false);
      }, 2500);
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Failed to submit ticket.');
    },
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help & Support Center</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card variant="softGreen" style={styles.ctaCard}>
          <View style={styles.ctaRow}>
            <HelpCircle size={24} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.ctaTitle}>24/7 Clinical Support</Text>
              <Text style={styles.ctaSubtitle}>Have questions about bookings, diagnostics, or medical records? We are here to help.</Text>
            </View>
          </View>

          <Button
            title="Create Support Ticket"
            size="sm"
            onPress={() => setShowTicketModal(true)}
            icon={<MessageSquare size={14} color="#FFF" />}
            style={styles.ticketBtn}
          />
        </Card>

        {/* My Open Tickets */}
        {isAuthenticated && tickets.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>My Open Inquiries</Text>
            {tickets.map((t) => (
              <Card key={t.id} style={styles.ticketCard}>
                <View style={styles.ticketTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.ticketSubject}>{t.subject}</Text>
                    <Text style={styles.ticketDate}>{new Date(t.createdAt).toLocaleDateString()}</Text>
                  </View>
                  <Badge label={t.status.toUpperCase()} variant={t.status === 'resolved' ? 'success' : 'warning'} />
                </View>
                <Text style={styles.ticketMsg}>{t.message}</Text>
              </Card>
            ))}
          </>
        )}

        {/* FAQ Accordion */}
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        {FAQS.map((faq, idx) => {
          const isExpanded = expandedFaq === idx;
          return (
            <Card key={idx} style={styles.faqCard}>
              <TouchableOpacity
                onPress={() => setExpandedFaq(isExpanded ? null : idx)}
                style={styles.faqHeader}
              >
                <Text style={styles.faqQuestion}>{faq.q}</Text>
                {isExpanded ? (
                  <ChevronUp size={18} color={colors.primary} />
                ) : (
                  <ChevronDown size={18} color={colors.mutedForeground} />
                )}
              </TouchableOpacity>
              {isExpanded && <Text style={styles.faqAnswer}>{faq.a}</Text>}
            </Card>
          );
        })}
      </ScrollView>

      {/* Ticket Modal */}
      <Modal visible={showTicketModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Contact Support</Text>
                <Text style={styles.modalSubtitle}>Our medical operations team replies within 2 hours.</Text>
              </View>
              <TouchableOpacity onPress={() => setShowTicketModal(false)}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            {ticketSuccess ? (
              <View style={styles.successBox}>
                <CheckCircle2 size={32} color={colors.primary} style={{ marginBottom: 8 }} />
                <Text style={styles.successTitle}>Inquiry Dispatched!</Text>
                <Text style={styles.successSub}>{ticketSuccess}</Text>
              </View>
            ) : (
              <>
                <Input
                  label="Subject / Topic"
                  placeholder="e.g. Reschedule assistance for Dr. Vigen visit"
                  value={subject}
                  onChangeText={setSubject}
                />

                <Input
                  label="Description / Question"
                  placeholder="Describe your query or issue in detail..."
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  numberOfLines={4}
                  style={{ minHeight: 80, textAlignVertical: 'top' }}
                />

                <Button
                  title="Submit Support Inquiry"
                  onPress={() => {
                    if (!subject.trim() || !message.trim()) {
                      alert('Please provide subject and message.');
                      return;
                    }
                    ticketMutation.mutate();
                  }}
                  loading={ticketMutation.isPending}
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
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  ctaCard: {
    padding: 16,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  ctaTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 2,
  },
  ctaSubtitle: {
    fontSize: 12,
    color: colors.mutedForeground,
    lineHeight: 16,
  },
  ticketBtn: {
    alignSelf: 'flex-start',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    marginTop: 6,
  },
  ticketCard: {
    padding: 14,
  },
  ticketTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  ticketSubject: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  ticketDate: {
    fontSize: 11,
    color: colors.mutedForeground,
    marginTop: 1,
  },
  ticketMsg: {
    fontSize: 12,
    color: colors.foreground,
  },
  faqCard: {
    padding: 14,
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.foreground,
    flex: 1,
    paddingRight: 8,
  },
  faqAnswer: {
    fontSize: 12,
    color: colors.mutedForeground,
    lineHeight: 18,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 8,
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
  successBox: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 4,
  },
  successSub: {
    fontSize: 13,
    color: colors.foreground,
    textAlign: 'center',
  },
});
