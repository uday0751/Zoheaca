import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Modal,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  User,
  ShieldCheck,
  Users,
  Bell,
  HelpCircle,
  LogOut,
  ChevronRight,
  Sparkles,
  LogIn,
  UserPlus,
  MessageSquare,
  Receipt,
  Info,
  AlertCircle,
  Edit3,
  X,
  HeartPulse,
} from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { colors, radii } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { patientsApi, UpdatePatientProfilePayload } from '../../src/api/patients';

export default function ProfileScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, logout } = useAuthStore();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [bloodGroup, setBloodGroup] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | ''>('');
  const [address, setAddress] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [dob, setDob] = useState('');

  // Fetch real patient profile from PostgreSQL
  const { data: profileData, isLoading: loadingProfile } = useQuery({
    queryKey: ['my-patient-profile'],
    queryFn: () => patientsApi.getMyProfile(),
    enabled: isAuthenticated && user?.role === 'patient',
  });

  const patientProfile = profileData?.profile;

  // Sync state when opening edit modal
  const handleOpenEdit = () => {
    setBloodGroup(patientProfile?.bloodGroup || '');
    setGender((patientProfile?.gender as any) || '');
    setAddress(patientProfile?.address || '');
    setEmergencyName(patientProfile?.emergencyContactName || '');
    setEmergencyPhone(patientProfile?.emergencyContactPhone || '');
    setDob(patientProfile?.dob ? patientProfile.dob.slice(0, 10) : '');
    setEditModalOpen(true);
  };

  // Update profile mutation
  const updateMutation = useMutation({
    mutationFn: (payload: UpdatePatientProfilePayload) => patientsApi.updateMyProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-patient-profile'] });
      setEditModalOpen(false);
      Alert.alert('Updated', 'Clinical profile updated successfully.');
    },
    onError: (err: any) => {
      Alert.alert('Update Failed', err.response?.data?.message || 'Could not update profile.');
    },
  });

  const handleSaveProfile = () => {
    const payload: UpdatePatientProfilePayload = {
      bloodGroup: bloodGroup.trim() || undefined,
      gender: gender ? (gender as any) : undefined,
      address: address.trim() || undefined,
      emergencyContactName: emergencyName.trim() || undefined,
      emergencyContactPhone: emergencyPhone.trim() || undefined,
      dob: dob.trim() || undefined,
    };
    updateMutation.mutate(payload);
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header title="My Profile" subtitle="Account & Health Settings" showNotification={false} />

      <ScrollView contentContainerStyle={styles.content}>
        {/* User Card or Auth Prompt */}
        {isAuthenticated && user ? (
          <>
            <Card style={styles.userCard}>
              <View style={styles.userTop}>
                <View style={styles.userAvatar}>
                  <User size={28} color={colors.primary} />
                </View>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{user.name}</Text>
                  <Text style={styles.userEmail}>{user.email}</Text>
                  <View style={styles.badgeRow}>
                    <Badge label={`Verified ${user.role.toUpperCase()}`} variant="success" />
                    <Badge label={`ID #${user.id.slice(0, 8).toUpperCase()}`} variant="neutral" />
                  </View>
                </View>
              </View>
            </Card>

            {/* Emergency & Vitals Mini-Card */}
            <Card variant="softGreen" style={styles.vitalsCard}>
              <View style={styles.vitalsHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <HeartPulse size={16} color={colors.primary} />
                  <Text style={styles.vitalsHeading}>Clinical Records & Emergency</Text>
                </View>
                <TouchableOpacity onPress={handleOpenEdit} style={styles.editBtn}>
                  <Edit3 size={14} color={colors.primary} />
                  <Text style={styles.editText}>Edit</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.vitalsRow}>
                <View style={styles.vitalItem}>
                  <Text style={styles.vitalLabel}>Blood Group</Text>
                  <Text style={styles.vitalValue}>{patientProfile?.bloodGroup || 'Not set'}</Text>
                </View>
                <View style={styles.vitalDivider} />
                <View style={styles.vitalItem}>
                  <Text style={styles.vitalLabel}>Gender</Text>
                  <Text style={styles.vitalValue}>
                    {patientProfile?.gender ? patientProfile.gender.toUpperCase() : 'Not set'}
                  </Text>
                </View>
                <View style={styles.vitalDivider} />
                <View style={styles.vitalItem}>
                  <Text style={styles.vitalLabel}>Emergency</Text>
                  <Text style={styles.vitalValue}>
                    {patientProfile?.emergencyContactName || user.phone || 'Not set'}
                  </Text>
                </View>
              </View>
            </Card>
          </>
        ) : (
          <Card variant="softGreen" style={styles.authCard}>
            <View style={styles.authHeader}>
              <View style={styles.authBadge}>
                <ShieldCheck size={24} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.authTitle}>Sign in to Zoheaca</Text>
                <Text style={styles.authSubtitle}>
                  Unlock your prescriptions, digital health locker, and consultation history.
                </Text>
              </View>
            </View>

            <View style={styles.authBtnRow}>
              <Button
                title="Sign In"
                size="sm"
                onPress={() => router.push('/(auth)/login')}
                icon={<LogIn size={14} color="#FFF" />}
                style={{ flex: 1 }}
              />
              <Button
                title="Create Account"
                variant="outline"
                size="sm"
                onPress={() => router.push('/(auth)/register')}
                icon={<UserPlus size={14} color={colors.primary} />}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        )}

        {/* Menu Items */}
        <View style={styles.menuGroup}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/waitlist')}
          >
            <View style={[styles.menuIcon, { backgroundColor: '#F0FDF4' }]}>
              <Sparkles size={18} color={colors.primary} />
            </View>
            <Text style={styles.menuTitle}>AI Health Assistant Waitlist</Text>
            <ChevronRight size={18} color={colors.mutedForeground} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/family')}
          >
            <View style={[styles.menuIcon, { backgroundColor: '#FDF2F8' }]}>
              <Users size={18} color="#EC4899" />
            </View>
            <Text style={styles.menuTitle}>Family Relationships</Text>
            <ChevronRight size={18} color={colors.mutedForeground} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/messages')}
          >
            <View style={[styles.menuIcon, { backgroundColor: '#EFF6FF' }]}>
              <MessageSquare size={18} color={colors.accent} />
            </View>
            <Text style={styles.menuTitle}>Clinical Messages</Text>
            <ChevronRight size={18} color={colors.mutedForeground} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/payments')}
          >
            <View style={[styles.menuIcon, { backgroundColor: '#ECFDF5' }]}>
              <Receipt size={18} color={colors.primary} />
            </View>
            <Text style={styles.menuTitle}>Billing & Invoices</Text>
            <ChevronRight size={18} color={colors.mutedForeground} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/notifications')}
          >
            <View style={[styles.menuIcon, { backgroundColor: '#FFFBEB' }]}>
              <Bell size={18} color="#F59E0B" />
            </View>
            <Text style={styles.menuTitle}>Notification Center</Text>
            <ChevronRight size={18} color={colors.mutedForeground} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/support')}
          >
            <View style={[styles.menuIcon, { backgroundColor: '#F5F3FF' }]}>
              <HelpCircle size={18} color="#8B5CF6" />
            </View>
            <Text style={styles.menuTitle}>Help & Support Tickets</Text>
            <ChevronRight size={18} color={colors.mutedForeground} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/static/emergency')}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.destructiveLight }]}>
              <AlertCircle size={18} color={colors.destructive} />
            </View>
            <Text style={styles.menuTitle}>Emergency Clinical Help</Text>
            <ChevronRight size={18} color={colors.mutedForeground} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/static/about')}
          >
            <View style={[styles.menuIcon, { backgroundColor: '#F8FAFC' }]}>
              <Info size={18} color={colors.foreground} />
            </View>
            <Text style={styles.menuTitle}>About Zoheaca Healthcare</Text>
            <ChevronRight size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        {/* Logout Button if authenticated */}
        {isAuthenticated && (
          <Button
            title="Sign Out"
            variant="outline"
            onPress={handleLogout}
            icon={<LogOut size={16} color={colors.destructive} />}
            textStyle={{ color: colors.destructive }}
            style={styles.logoutBtn}
          />
        )}
      </ScrollView>

      {/* Edit Clinical Profile Modal */}
      <Modal visible={editModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Edit Clinical Profile</Text>
                <Text style={styles.modalSubtitle}>Update your emergency info and health profile.</Text>
              </View>
              <TouchableOpacity onPress={() => setEditModalOpen(false)}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              <Input
                label="Blood Group"
                placeholder="e.g. O +ve, A +ve, B -ve"
                value={bloodGroup}
                onChangeText={setBloodGroup}
              />

              <View>
                <Text style={styles.inputLabel}>Gender</Text>
                <View style={styles.genderRow}>
                  {(['male', 'female', 'other'] as const).map((g) => {
                    const isSelected = gender === g;
                    return (
                      <TouchableOpacity
                        key={g}
                        onPress={() => setGender(g)}
                        style={[styles.genderBtn, isSelected && styles.genderBtnActive]}
                      >
                        <Text style={[styles.genderBtnText, isSelected && styles.genderBtnTextActive]}>
                          {g.charAt(0).toUpperCase() + g.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <Input
                label="Date of Birth"
                placeholder="YYYY-MM-DD"
                value={dob}
                onChangeText={setDob}
              />

              <Input
                label="Address / City"
                placeholder="Residential Address or City"
                value={address}
                onChangeText={setAddress}
              />

              <Input
                label="Emergency Contact Name"
                placeholder="Full Name (Parent/Spouse/Guardian)"
                value={emergencyName}
                onChangeText={setEmergencyName}
              />

              <Input
                label="Emergency Contact Phone"
                placeholder="+91 XXXXX XXXXX"
                value={emergencyPhone}
                onChangeText={setEmergencyPhone}
                keyboardType="phone-pad"
              />

              <View style={styles.modalBtnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setEditModalOpen(false)}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Save Profile"
                  onPress={handleSaveProfile}
                  loading={updateMutation.isPending}
                  style={{ flex: 1 }}
                />
              </View>
            </ScrollView>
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
  content: {
    padding: 16,
    gap: 16,
  },
  userCard: {
    padding: 16,
  },
  userTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 54,
    height: 54,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.2)',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.foreground,
  },
  userEmail: {
    fontSize: 13,
    color: colors.mutedForeground,
    marginBottom: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  vitalsCard: {
    padding: 14,
  },
  vitalsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(22, 163, 74, 0.15)',
    paddingBottom: 6,
  },
  vitalsHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
    backgroundColor: '#FFFFFF',
  },
  editText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  vitalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vitalItem: {
    flex: 1,
    alignItems: 'center',
  },
  vitalLabel: {
    fontSize: 11,
    color: colors.mutedForeground,
    marginBottom: 2,
  },
  vitalValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  vitalDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.borderLight,
  },
  authCard: {
    padding: 16,
  },
  authHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 12,
  },
  authBadge: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 2,
  },
  authSubtitle: {
    fontSize: 12,
    color: colors.mutedForeground,
    lineHeight: 16,
  },
  authBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  menuGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  menuIcon: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.foreground,
  },
  logoutBtn: {
    marginTop: 8,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.foreground,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.foreground,
    marginBottom: 6,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderBtnActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  genderBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.mutedForeground,
  },
  genderBtnTextActive: {
    color: colors.primary,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    marginBottom: 20,
  },
});
