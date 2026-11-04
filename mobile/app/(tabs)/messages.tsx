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
import { MessageSquare, User, Clock, ChevronRight } from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { colors, radii } from '../../src/theme/colors';
import { messagingApi } from '../../src/api/messaging';
import { useAuthStore } from '../../src/store/authStore';

export default function TabMessagesScreen() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['conversations-list'],
    queryFn: () => messagingApi.listConversations(),
    enabled: isAuthenticated,
    refetchInterval: 5000,
  });

  const conversations = data?.conversations || [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header
        title="Messages"
        subtitle="Chat with verified doctors & care team"
        showNotification={false}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.brandDark} />}
        showsVerticalScrollIndicator={false}
      >
        {!isAuthenticated ? (
          <EmptyState
            icon={<MessageSquare size={36} color={colors.mutedForeground} />}
            title="Sign in to view messages"
            description="Message your consulting physician and clinical care coordinators securely."
            actionTitle="Sign In"
            onAction={() => router.push('/(auth)/login')}
          />
        ) : isLoading ? (
          <View style={{ gap: 12 }}>
            <Skeleton height={80} borderRadius={radii.lg} />
            <Skeleton height={80} borderRadius={radii.lg} />
          </View>
        ) : conversations.length === 0 ? (
          <EmptyState
            icon={<MessageSquare size={36} color={colors.mutedForeground} />}
            title="No messages yet"
            description="Direct conversations with doctors appear here after booking a consultation."
            actionTitle="Find Doctors"
            onAction={() => router.push('/doctors')}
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
                      <User size={20} color={colors.brandDark} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.nameRow}>
                        <Text style={styles.name}>{otherParticipant?.name || 'Zoheaca Care Doctor'}</Text>
                        <Text style={styles.time}>
                          {conv.lastMessageAt ? new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </Text>
                      </View>
                      <Text style={styles.preview} numberOfLines={1}>
                        {conv.lastMessage?.body || 'Tap to view consultation messages'}
                      </Text>
                    </View>
                    <ChevronRight size={18} color={colors.mutedForeground} />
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
  content: {
    padding: 16,
    gap: 12,
  },
  convCard: {
    padding: 14,
    borderRadius: radii.xl,
    borderColor: colors.cardBorder,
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
    backgroundColor: colors.brandMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  time: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  preview: {
    fontSize: 13,
    color: colors.mutedForeground,
  },
});
