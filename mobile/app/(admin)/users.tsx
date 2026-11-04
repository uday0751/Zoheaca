import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Users, Shield, User, Mail, MoreVertical } from 'lucide-react-native';
import { colors, radii } from '../../src/theme/colors';
import { adminApi } from '../../src/api/admin';
import { PortalHomeHeader, Card, Badge, Button, EmptyState } from '../../src/components/ui';

export default function AdminUsersScreen() {
  const [roleFilter, setRoleFilter] = useState<'all' | 'patient' | 'doctor' | 'hospital' | 'staff'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-users-list', roleFilter],
    queryFn: () => adminApi.listUsers(roleFilter === 'all' ? undefined : { role: roleFilter }),
  });

  const users = data?.users || [];

  const filtered = users.filter((u: any) =>
    !searchQuery.trim() ||
    u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const ROLES = [
    { key: 'all', label: 'All Accounts' },
    { key: 'patient', label: 'Patients' },
    { key: 'doctor', label: 'Doctors' },
    { key: 'hospital', label: 'Hospitals' },
    { key: 'staff', label: 'Staff' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="User & RBAC Directory"
        subtitle="Global platform identity & permission controls"
        searchPlaceholder="Search by name, email, role..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Homepage-style Category Pills */}
      <View style={styles.pillsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
          {ROLES.map((r) => {
            const isSelected = roleFilter === r.key;
            return (
              <TouchableOpacity
                key={r.key}
                onPress={() => setRoleFilter(r.key as any)}
                style={[styles.pill, isSelected && styles.pillActive]}
              >
                <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                  {r.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No Users Match Filter"
            description="Accounts matching your role filter or search keyword will appear here."
            icon={<Users size={36} color={colors.primary} />}
          />
        ) : (
          filtered.map((u: any) => {
            const roleBadgeVariant =
              u.role === 'admin'
                ? 'destructive'
                : u.role === 'doctor'
                ? 'primary'
                : u.role === 'hospital'
                ? 'warning'
                : 'neutral';

            return (
              <Card key={u.id} style={styles.userCard}>
                <View style={styles.userRow}>
                  <View style={styles.avatarWrap}>
                    <Text style={styles.avatarLetter}>
                      {u.name?.charAt(0) || 'U'}
                    </Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.nameHeader}>
                      <Text style={styles.userName}>{u.name || 'User'}</Text>
                      <Badge label={u.role?.toUpperCase() || 'USER'} variant={roleBadgeVariant as any} />
                    </View>
                    <Text style={styles.userEmail}>{u.email}</Text>
                  </View>
                </View>

                <View style={styles.footerRow}>
                  <Text style={styles.createdText}>
                    Joined: {new Date(u.createdAt || Date.now()).toLocaleDateString()}
                  </Text>
                  <Button
                    title="Manage Access"
                    size="sm"
                    variant="outline"
                    onPress={() => {}}
                  />
                </View>
              </Card>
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
  pillsContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    paddingBottom: 10,
  },
  pillsRow: {
    paddingHorizontal: 20,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pillActive: {
    backgroundColor: colors.brandDark,
    borderColor: colors.brandDark,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  content: {
    padding: 20,
    paddingBottom: 110,
    gap: 14,
  },
  userCard: {
    padding: 16,
    borderRadius: radii.xl,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    gap: 12,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.foreground,
  },
  nameHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  userEmail: {
    fontSize: 12,
    color: colors.mutedForeground,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
  createdText: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
});
