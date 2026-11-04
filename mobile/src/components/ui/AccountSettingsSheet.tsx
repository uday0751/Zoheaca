import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Settings,
  User,
  ShieldCheck,
  CreditCard,
  FolderHeart,
  HelpCircle,
  LogOut,
  ChevronRight,
  X,
  LogIn,
  Bell,
  Activity,
  Sliders,
  Home,
} from 'lucide-react-native';
import { colors, radii } from '../../theme/colors';
import { useAuthStore } from '../../store/authStore';
import { Badge } from './Badge';
import { Button } from './Button';

interface AccountSettingsSheetProps {
  visible: boolean;
  onClose: () => void;
}

export const AccountSettingsSheet: React.FC<AccountSettingsSheetProps> = ({
  visible,
  onClose,
}) => {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();

  const handleSignOut = async () => {
    onClose();
    await logout();
    router.replace('/(auth)/login');
  };

  const handleNavigate = (route: string) => {
    onClose();
    router.push(route as any);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={styles.sheetHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.settingsIconWrap}>
                <Settings size={18} color={colors.primary} />
              </View>
              <Text style={styles.sheetTitle}>Account & Settings</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <X size={20} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetScroll}>
            {/* User Profile Card */}
            {isAuthenticated && user ? (
              <View style={styles.userCard}>
                <View style={styles.userAvatar}>
                  <Text style={styles.userAvatarText}>
                    {user.name ? user.name.slice(0, 2).toUpperCase() : 'ZH'}
                  </Text>
                </View>
                <View style={styles.userMeta}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {user.name}
                  </Text>
                  <Text style={styles.userEmail} numberOfLines={1}>
                    {user.email}
                  </Text>
                  <View style={styles.badgeRow}>
                    <Badge
                      label={user.role.toUpperCase()}
                      variant={user.role === 'admin' ? 'destructive' : user.role === 'doctor' ? 'info' : 'success'}
                    />
                    <Badge label={`ID #${user.id.slice(0, 6).toUpperCase()}`} variant="neutral" />
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.guestCard}>
                <View style={styles.guestIcon}>
                  <User size={24} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.guestTitle}>Sign in to Zoheaca</Text>
                  <Text style={styles.guestSub}>Access your consultations, locker & appointments.</Text>
                </View>
                <Button
                  title="Login"
                  size="sm"
                  onPress={() => {
                    onClose();
                    router.push('/(auth)/login');
                  }}
                  icon={<LogIn size={14} color="#FFF" />}
                />
              </View>
            )}

            {/* Menu Sections */}
            <Text style={styles.sectionLabel}>NAVIGATION</Text>
            <View style={styles.menuContainer}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  onClose();
                  if (!user) {
                    router.push('/');
                  } else if (user.role === 'doctor') {
                    router.push('/(doctor)');
                  } else if (user.role === 'hospital' || user.role === 'staff') {
                    router.push('/(hospital)');
                  } else if (user.role === 'admin') {
                    router.push('/(admin)');
                  } else {
                    router.push('/(patient)');
                  }
                }}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIconBox, { backgroundColor: '#F0FDF4' }]}>
                  <Home size={18} color={colors.primary} />
                </View>
                <View style={styles.menuItemTextCol}>
                  <Text style={styles.menuItemTitle}>Portal Home</Text>
                  <Text style={styles.menuItemSubtitle}>Return to main dashboard overview</Text>
                </View>
                <ChevronRight size={18} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>MY ACCOUNT</Text>
            <View style={styles.menuContainer}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleNavigate('/profile')}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIconBox, { backgroundColor: '#F0FDF4' }]}>
                  <User size={18} color={colors.primary} />
                </View>
                <View style={styles.menuItemTextCol}>
                  <Text style={styles.menuItemTitle}>My Profile</Text>
                  <Text style={styles.menuItemSubtitle}>Personal, emergency contacts & vitals</Text>
                </View>
                <ChevronRight size={18} color="#9CA3AF" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleNavigate('/records')}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIconBox, { backgroundColor: '#EFF6FF' }]}>
                  <FolderHeart size={18} color="#3B82F6" />
                </View>
                <View style={styles.menuItemTextCol}>
                  <Text style={styles.menuItemTitle}>Health Vault & Records</Text>
                  <Text style={styles.menuItemSubtitle}>Encrypted prescriptions & test reports</Text>
                </View>
                <ChevronRight size={18} color="#9CA3AF" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleNavigate('/payments')}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIconBox, { backgroundColor: '#ECFDF5' }]}>
                  <CreditCard size={18} color={colors.brandDark} />
                </View>
                <View style={styles.menuItemTextCol}>
                  <Text style={styles.menuItemTitle}>Billing & Invoices</Text>
                  <Text style={styles.menuItemSubtitle}>Payment history & doctor invoices</Text>
                </View>
                <ChevronRight size={18} color="#9CA3AF" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleNavigate('/notifications')}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIconBox, { backgroundColor: '#FFFBEB' }]}>
                  <Bell size={18} color="#F59E0B" />
                </View>
                <View style={styles.menuItemTextCol}>
                  <Text style={styles.menuItemTitle}>Notification Preferences</Text>
                  <Text style={styles.menuItemSubtitle}>Clinical alerts & appointment reminders</Text>
                </View>
                <ChevronRight size={18} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>SUPPORT & COMPLIANCE</Text>
            <View style={styles.menuContainer}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleNavigate('/support')}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIconBox, { backgroundColor: '#F5F3FF' }]}>
                  <HelpCircle size={18} color="#8B5CF6" />
                </View>
                <View style={styles.menuItemTextCol}>
                  <Text style={styles.menuItemTitle}>Help & Support Desk</Text>
                  <Text style={styles.menuItemSubtitle}>Create support tickets & FAQs</Text>
                </View>
                <ChevronRight size={18} color="#9CA3AF" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleNavigate('/static/about')}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIconBox, { backgroundColor: '#F8FAFC' }]}>
                  <ShieldCheck size={18} color="#64748B" />
                </View>
                <View style={styles.menuItemTextCol}>
                  <Text style={styles.menuItemTitle}>Security & DPDP Privacy</Text>
                  <Text style={styles.menuItemSubtitle}>HIPAA & Indian Health Data standards</Text>
                </View>
                <ChevronRight size={18} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            {/* Sign Out Option */}
            {isAuthenticated ? (
              <TouchableOpacity
                style={styles.signOutBtn}
                onPress={handleSignOut}
                activeOpacity={0.8}
              >
                <LogOut size={18} color={colors.destructive} />
                <Text style={styles.signOutText}>Sign Out of Zoheaca</Text>
              </TouchableOpacity>
            ) : null}

            <Text style={styles.versionText}>Zoheaca Healthcare v1.0.0 (PG Prisma Build)</Text>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 32,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  settingsIconWrap: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.foreground,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetScroll: {
    paddingTop: 16,
    paddingBottom: 20,
    gap: 12,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    padding: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.2)',
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    backgroundColor: '#047857',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  userAvatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  userMeta: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginBottom: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  guestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    padding: 14,
    borderRadius: radii.lg,
    gap: 12,
  },
  guestIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  guestSub: {
    fontSize: 11,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.mutedForeground,
    letterSpacing: 0.8,
    marginTop: 8,
    marginLeft: 4,
  },
  menuContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuItemTextCol: {
    flex: 1,
  },
  menuItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.foreground,
  },
  menuItemSubtitle: {
    fontSize: 11,
    color: colors.mutedForeground,
    marginTop: 1,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: colors.destructiveLight,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    marginTop: 8,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.destructive,
  },
  versionText: {
    fontSize: 11,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 6,
  },
});
