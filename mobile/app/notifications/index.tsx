import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
  Switch,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  Settings,
  Calendar,
  FileText,
  CreditCard,
  User,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { colors, radii } from '../../src/theme/colors';
import { notificationsApi, NotificationItem, NotificationPreferences } from '../../src/api/notifications';
import { useAuthStore } from '../../src/store/authStore';

export default function NotificationsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();

  const [unreadOnly, setUnreadOnly] = useState(false);
  const [showPrefModal, setShowPrefModal] = useState(false);

  // Live Query: Notifications
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['notifications-list', unreadOnly],
    queryFn: () => notificationsApi.listNotifications({ unreadOnly }),
    enabled: isAuthenticated,
  });

  // Live Query: Preferences
  const { data: prefData } = useQuery({
    queryKey: ['notification-preferences'],
    queryFn: () => notificationsApi.getPreferences(),
    enabled: isAuthenticated && showPrefModal,
  });

  const [prefs, setPrefs] = useState<NotificationPreferences>({
    email: true,
    sms: true,
    whatsapp: true,
    inApp: true,
  });

  const notifications = data?.notifications || [];

  // Mark single read mutation
  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
      queryClient.invalidateQueries({ queryKey: ['unread-notifications-count'] });
    },
  });

  // Mark all read mutation
  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
      queryClient.invalidateQueries({ queryKey: ['unread-notifications-count'] });
    },
  });

  // Update preferences mutation
  const prefMutation = useMutation({
    mutationFn: (newPrefs: NotificationPreferences) => notificationsApi.updatePreferences(newPrefs),
    onSuccess: () => {
      setShowPrefModal(false);
      alert('Notification channels updated.');
    },
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'appointment':
        return <Calendar size={18} color={colors.primary} />;
      case 'medical':
        return <FileText size={18} color="#8B5CF6" />;
      case 'billing':
        return <CreditCard size={18} color="#F59E0B" />;
      default:
        return <Bell size={18} color={colors.accent} />;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notification Center</Text>
        <TouchableOpacity onPress={() => setShowPrefModal(true)} style={styles.prefBtn}>
          <Settings size={20} color={colors.foreground} />
        </TouchableOpacity>
      </View>

      <View style={styles.actionBar}>
        <TouchableOpacity
          onPress={() => setUnreadOnly((prev) => !prev)}
          style={[styles.filterChip, unreadOnly && styles.filterChipActive]}
        >
          <Text style={[styles.filterChipText, unreadOnly && styles.filterChipTextActive]}>
            {unreadOnly ? 'Showing Unread' : 'All Notifications'}
          </Text>
        </TouchableOpacity>

        {notifications.some((n) => !n.isRead) && (
          <TouchableOpacity
            onPress={() => markAllMutation.mutate()}
            style={styles.markAllBtn}
          >
            <CheckCheck size={16} color={colors.primary} />
            <Text style={styles.markAllText}>Mark all as read</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {!isAuthenticated ? (
          <EmptyState
            icon={<Bell size={36} color={colors.mutedForeground} />}
            title="Sign in to view alerts"
            description="Appointment updates, prescription reminders, and lab alerts appear here."
            actionTitle="Sign In"
            onAction={() => router.push('/(auth)/login')}
          />
        ) : isLoading ? (
          <View style={{ gap: 12 }}>
            <Skeleton height={80} borderRadius={radii.md} />
            <Skeleton height={80} borderRadius={radii.md} />
            <Skeleton height={80} borderRadius={radii.md} />
          </View>
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={<Bell size={36} color={colors.mutedForeground} />}
            title="All caught up!"
            description="You have no notifications or unread alerts right now."
          />
        ) : (
          notifications.map((item) => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.8}
              onPress={() => {
                if (!item.isRead) markReadMutation.mutate(item.id);
                if (item.actionUrl) {
                  if (item.actionUrl.includes('appointment')) router.push('/(tabs)/appointments');
                  else if (item.actionUrl.includes('vault') || item.actionUrl.includes('document')) router.push('/(tabs)/records');
                }
              }}
            >
              <Card
                style={[
                  styles.notifCard,
                  !item.isRead ? styles.unreadCard : null,
                ]}
              >
                <View style={styles.notifRow}>
                  <View style={styles.iconCircle}>{getCategoryIcon(item.category)}</View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text style={[styles.notifTitle, !item.isRead && styles.unreadTitle]}>
                        {item.title}
                      </Text>
                      {!item.isRead && <View style={styles.unreadDot} />}
                    </View>
                    <Text style={styles.notifMessage}>{item.message}</Text>
                    <Text style={styles.notifTime}>{new Date(item.createdAt).toLocaleString()}</Text>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Preferences Sheet */}
      <Modal visible={showPrefModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Notification Channels</Text>
                <Text style={styles.modalSubtitle}>Configure where you receive medical alerts.</Text>
              </View>
              <TouchableOpacity onPress={() => setShowPrefModal(false)}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <View style={styles.prefItem}>
              <View>
                <Text style={styles.prefLabel}>WhatsApp Notifications</Text>
                <Text style={styles.prefSub}>Instant appointment & prescription alerts</Text>
              </View>
              <Switch
                value={prefs.whatsapp}
                onValueChange={(val) => setPrefs((p) => ({ ...p, whatsapp: val }))}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <View style={styles.prefItem}>
              <View>
                <Text style={styles.prefLabel}>SMS Notifications</Text>
                <Text style={styles.prefSub}>Security verification & OTP alerts</Text>
              </View>
              <Switch
                value={prefs.sms}
                onValueChange={(val) => setPrefs((p) => ({ ...p, sms: val }))}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <View style={styles.prefItem}>
              <View>
                <Text style={styles.prefLabel}>Email Summaries</Text>
                <Text style={styles.prefSub}>Invoices, lab reports & booking receipts</Text>
              </View>
              <Switch
                value={prefs.email}
                onValueChange={(val) => setPrefs((p) => ({ ...p, email: val }))}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <Button
              title="Save Preferences"
              onPress={() => prefMutation.mutate(prefs)}
              loading={prefMutation.isPending}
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefBtn: {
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
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
  },
  filterChipActive: {
    backgroundColor: colors.primaryLight,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.mutedForeground,
  },
  filterChipTextActive: {
    color: colors.primary,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  content: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  notifCard: {
    padding: 14,
  },
  unreadCard: {
    backgroundColor: '#F0FDF4',
    borderColor: 'rgba(22, 163, 74, 0.3)',
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.foreground,
  },
  unreadTitle: {
    fontWeight: '700',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
  },
  notifMessage: {
    fontSize: 12,
    color: colors.mutedForeground,
    lineHeight: 16,
    marginBottom: 4,
  },
  notifTime: {
    fontSize: 10,
    color: colors.mutedForeground,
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
    marginBottom: 20,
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
  prefItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  prefLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.foreground,
  },
  prefSub: {
    fontSize: 11,
    color: colors.mutedForeground,
    marginTop: 2,
  },
});
