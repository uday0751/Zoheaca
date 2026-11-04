import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MessageSquare, User, Clock, ChevronRight } from 'lucide-react-native';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { colors, radii } from '../../src/theme/colors';
import { messagingApi } from '../../src/api/messaging';
import { useAuthStore } from '../../src/store/authStore';

export default function MessagesScreen() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['conversations-list'],
    queryFn: () => messagingApi.listConversations(),
    enabled: isAuthenticated,
    refetchInterval: 5000, // Poll every 5s while open
  });

  const conversations = data?.conversations || [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Clinical Messaging</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {!isAuthenticated ? (
          <EmptyState
            icon={<MessageSquare size={36} color={colors.mutedForeground} />}
            title="Sign in to chat with doctors"
            description="Message your consulting physician and clinical care coordinators securely."
            actionTitle="Sign In"
            onAction={() => router.push('/(auth)/login')}
          />
        ) : isLoading ? (
          <View style={{ gap: 12 }}>
            <Skeleton height={80} borderRadius={radii.md} />
            <Skeleton height={80} borderRadius={radii.md} />
          </View>
        ) : conversations.length === 0 ? (
          <EmptyState
            icon={<MessageSquare size={36} color={colors.mutedForeground} />}
            title="No active conversations"
            description="Direct conversations with doctors appear after booking or upon clinical inquiry."
            actionTitle="Find Doctors"
            onAction={() => router.push('/(tabs)/doctors')}
          />
        ) : (
          conversations.map((conv) => {
            const otherParticipant = conv.participants.find((p) => p.userId !== user?.id)?.user;
            return (
              <TouchableOpacity
                key={conv.id}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: '/messages/[id]',
                    params: { id: conv.id, recipientName: otherParticipant?.name || 'Physician' },
                  })
                }
              >
                <Card style={styles.convCard}>
                  <View style={styles.convRow}>
                    <View style={styles.avatar}>
                      <User size={20} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.topRow}>
                        <Text style={styles.senderName}>{otherParticipant?.name || 'Clinical Care Team'}</Text>
                        {conv.lastMessageAt && (
                          <Text style={styles.timeText}>
                            {new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </Text>
                        )}
                      </View>
                      <Text style={styles.subjectText}>{conv.subject || 'Consultation Inquiry'}</Text>
                      <Text style={styles.lastMsg} numberOfLines={1}>
                        {conv.lastMessage?.body || 'No messages yet'}
                      </Text>
                    </View>
                    {(conv.unreadCount || 0) > 0 && (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadCountText}>{conv.unreadCount}</Text>
                      </View>
                    )}
                  </View>
                </Card>
              </TouchableOpacity>
            );
          })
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
    gap: 12,
    paddingBottom: 32,
  },
  convCard: {
    padding: 14,
  },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.2)',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  senderName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  timeText: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  subjectText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 1,
  },
  lastMsg: {
    fontSize: 13,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  unreadBadge: {
    width: 20,
    height: 20,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadCountText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
