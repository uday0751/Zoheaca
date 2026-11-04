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
  Users,
  UserPlus,
  Mail,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  AlertCircle,
  X,
} from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { colors, radii } from '../../src/theme/colors';
import { familyApi } from '../../src/api/family';
import { useAuthStore } from '../../src/store/authStore';
import { FamilyRelationship } from '../../src/types';

const RELATION_TYPES: Array<'spouse' | 'child' | 'parent' | 'sibling' | 'other'> = [
  'spouse',
  'child',
  'parent',
  'sibling',
  'other',
];

export default function FamilyScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useAuthStore();

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [relationType, setRelationType] = useState<'spouse' | 'child' | 'parent' | 'sibling' | 'other'>('spouse');
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Live Query: Family Relationships
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['family-relationships'],
    queryFn: () => familyApi.listMyRelationships(),
    enabled: isAuthenticated,
  });

  const relationships = data?.relationships || [];

  // Invite Mutation
  const inviteMutation = useMutation({
    mutationFn: () => familyApi.createRelationship(inviteEmail.trim().toLowerCase(), relationType),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family-relationships'] });
      setShowInviteModal(false);
      setInviteEmail('');
      setInviteError(null);
      alert('Family invitation dispatched successfully.');
    },
    onError: (err: any) => {
      setInviteError(err.response?.data?.message || 'Failed to dispatch family invitation.');
    },
  });

  // Accept Mutation
  const acceptMutation = useMutation({
    mutationFn: (id: string) => familyApi.acceptRelationship(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family-relationships'] });
    },
  });

  // Revoke Mutation
  const revokeMutation = useMutation({
    mutationFn: (id: string) => familyApi.revokeRelationship(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family-relationships'] });
    },
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Family Healthcare Links</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner */}
        <Card variant="softGreen" style={styles.bannerCard}>
          <View style={styles.bannerRow}>
            <View style={styles.bannerIcon}>
              <Users size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>Manage Dependent & Caregiver Links</Text>
              <Text style={styles.bannerSubtitle}>
                Link family members by email to coordinate medical appointments, vaccinations, and authorized records.
              </Text>
            </View>
          </View>

          <Button
            title="Invite Family Member"
            size="sm"
            onPress={() => {
              if (!isAuthenticated) {
                router.push('/(auth)/login');
                return;
              }
              setShowInviteModal(true);
            }}
            icon={<UserPlus size={14} color="#FFF" />}
            style={styles.inviteBtn}
          />
        </Card>

        <Text style={styles.sectionTitle}>Connected Relationships</Text>

        {!isAuthenticated ? (
          <EmptyState
            icon={<Users size={36} color={colors.mutedForeground} />}
            title="Sign in to view family care"
            description="Link children, spouse, or elderly parents under your unified family care account."
            actionTitle="Sign In"
            onAction={() => router.push('/(auth)/login')}
          />
        ) : isLoading ? (
          <Skeleton height={110} borderRadius={radii.lg} />
        ) : relationships.length === 0 ? (
          <EmptyState
            icon={<Users size={36} color={colors.mutedForeground} />}
            title="No family members linked"
            description="Send an invite to link your spouse, child, or parent."
            actionTitle="Send Invite"
            onAction={() => setShowInviteModal(true)}
          />
        ) : (
          relationships.map((rel) => {
            const isRequester = rel.primaryUserId === user?.id;
            return (
              <Card key={rel.id} style={styles.relCard}>
                <View style={styles.relTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.relEmail}>{rel.relatedUserEmail}</Text>
                    <Text style={styles.relType}>
                      Relationship: <Text style={{ fontWeight: '700', color: colors.foreground }}>{rel.relationshipType.toUpperCase()}</Text>
                    </Text>
                  </View>
                  <Badge
                    label={rel.status}
                    variant={
                      rel.status === 'accepted'
                        ? 'success'
                        : rel.status === 'pending'
                        ? 'warning'
                        : 'destructive'
                    }
                  />
                </View>

                <View style={styles.relActions}>
                  {!isRequester && rel.status === 'pending' && (
                    <Button
                      title="Accept Invite"
                      size="sm"
                      variant="primary"
                      onPress={() => acceptMutation.mutate(rel.id)}
                      loading={acceptMutation.isPending}
                      icon={<CheckCircle2 size={13} color="#FFF" />}
                    />
                  )}

                  {rel.status === 'accepted' && (
                    <Button
                      title="Revoke Access"
                      size="sm"
                      variant="destructive"
                      onPress={() => revokeMutation.mutate(rel.id)}
                      loading={revokeMutation.isPending}
                    />
                  )}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Invite Family Member Modal */}
      <Modal visible={showInviteModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Invite Family Member</Text>
                <Text style={styles.modalSubtitle}>Enter their email address to send a secure link request.</Text>
              </View>
              <TouchableOpacity onPress={() => setShowInviteModal(false)}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            {inviteError && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{inviteError}</Text>
              </View>
            )}

            <Input
              label="Family Member Email Address"
              placeholder="e.g. spouse@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={inviteEmail}
              onChangeText={(val) => { setInviteEmail(val); setInviteError(null); }}
              leftIcon={<Mail size={18} color={colors.mutedForeground} />}
            />

            <Text style={styles.relationLabel}>Select Relationship</Text>
            <View style={styles.relationPillsRow}>
              {RELATION_TYPES.map((t) => {
                const isSelected = relationType === t;
                return (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setRelationType(t)}
                    style={[styles.relPill, isSelected && styles.relPillActive]}
                  >
                    <Text style={[styles.relPillText, isSelected && styles.relPillTextActive]}>
                      {t.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Button
              title="Dispatch Family Invite"
              onPress={() => {
                if (!inviteEmail.trim() || !inviteEmail.includes('@')) {
                  setInviteError('Please provide a valid email address.');
                  return;
                }
                inviteMutation.mutate();
              }}
              loading={inviteMutation.isPending}
              style={{ marginTop: 14 }}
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
  bannerCard: {
    padding: 16,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  bannerIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 2,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: colors.mutedForeground,
    lineHeight: 16,
  },
  inviteBtn: {
    alignSelf: 'flex-start',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    marginTop: 4,
  },
  relCard: {
    padding: 16,
  },
  relTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  relEmail: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 4,
  },
  relType: {
    fontSize: 12,
    color: colors.mutedForeground,
  },
  relActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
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
  errorBox: {
    backgroundColor: colors.destructiveLight,
    padding: 10,
    borderRadius: radii.md,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 12,
    color: colors.destructive,
  },
  relationLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.foreground,
    marginBottom: 8,
  },
  relationPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  relPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  relPillActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  relPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.mutedForeground,
  },
  relPillTextActive: {
    color: colors.primary,
  },
});
