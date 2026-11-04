import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Send, User } from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { messagingApi } from '../../src/api/messaging';
import { useAuthStore } from '../../src/store/authStore';

export default function ChatScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id, recipientName } = useLocalSearchParams<{ id: string; recipientName?: string }>();
  const user = useAuthStore((s) => s.user);

  const [inputBody, setInputBody] = useState('');

  // Live Query: Messages with 3-second polling
  const { data, refetch } = useQuery({
    queryKey: ['conversation-messages', id],
    queryFn: () => messagingApi.listMessages(id!),
    enabled: !!id,
    refetchInterval: 3000, // Live polling
  });

  const messages = data?.messages || [];

  // Send Mutation
  const sendMutation = useMutation({
    mutationFn: (body: string) => messagingApi.sendMessage(id!, body),
    onSuccess: () => {
      setInputBody('');
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', id] });
      refetch();
    },
  });

  const handleSend = () => {
    if (!inputBody.trim()) return;
    sendMutation.mutate(inputBody.trim());
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>{recipientName || 'Physician'}</Text>
          <Text style={styles.headerStatus}>Clinical Chat • Secure & Polled</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.messagesList} showsVerticalScrollIndicator={false}>
          {messages.map((m) => {
            const isMe = m.senderId === user?.id;
            return (
              <View
                key={m.id}
                style={[
                  styles.bubbleContainer,
                  isMe ? styles.bubbleRight : styles.bubbleLeft,
                ]}
              >
                <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                  <Text style={[styles.bubbleText, isMe ? styles.textMe : styles.textOther]}>
                    {m.body}
                  </Text>
                  <Text style={[styles.timeText, isMe ? styles.timeMe : styles.timeOther]}>
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <TextInput
            placeholder="Type a clinical message..."
            value={inputBody}
            onChangeText={setInputBody}
            style={styles.textInput}
            placeholderTextColor={colors.mutedForeground}
          />
          <TouchableOpacity
            onPress={handleSend}
            disabled={!inputBody.trim() || sendMutation.isPending}
            style={[styles.sendBtn, !inputBody.trim() && { opacity: 0.5 }]}
          >
            <Send size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  headerStatus: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },
  messagesList: {
    padding: 16,
    gap: 10,
    flexGrow: 1,
  },
  bubbleContainer: {
    flexDirection: 'row',
  },
  bubbleRight: {
    justifyContent: 'flex-end',
  },
  bubbleLeft: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: radii.lg,
  },
  bubbleMe: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  textMe: {
    color: '#FFFFFF',
  },
  textOther: {
    color: colors.foreground,
  },
  timeText: {
    fontSize: 9,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  timeMe: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  timeOther: {
    color: colors.mutedForeground,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: '#FFFFFF',
    gap: 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.full,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.foreground,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
