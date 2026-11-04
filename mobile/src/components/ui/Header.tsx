import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Bell, ShieldCheck, ArrowLeft, Settings, Home } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { colors, radii } from '../../theme/colors';
import { useAuthStore } from '../../store/authStore';
import { AccountSettingsSheet } from './AccountSettingsSheet';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  showNotification?: boolean;
  unreadCount?: number;
  onNotificationPress?: () => void;
  showSettings?: boolean;
  onSettingsPress?: () => void;
  showHome?: boolean;
  onHomePress?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  showNotification = false,
  unreadCount = 0,
  onNotificationPress,
  showSettings = true,
  onSettingsPress,
  showHome = true,
  onHomePress,
}) => {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleGoHome = () => {
    if (onHomePress) {
      onHomePress();
      return;
    }
    if (!user) {
      router.push('/');
      return;
    }
    switch (user.role) {
      case 'doctor':
        router.push('/(doctor)');
        break;
      case 'hospital':
      case 'staff':
        router.push('/(hospital)');
        break;
      case 'admin':
        router.push('/(admin)');
        break;
      case 'patient':
      default:
        router.push('/(patient)');
        break;
    }
  };

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else {
      router.back();
    }
  };

  const handleOpenSettings = () => {
    if (onSettingsPress) {
      onSettingsPress();
    } else {
      setSettingsOpen(true);
    }
  };

  return (
    <>
      <View style={styles.header}>
        <View style={styles.left}>
          {showBack ? (
            <TouchableOpacity onPress={handleBack} style={styles.backBtn} activeOpacity={0.7}>
              <ArrowLeft size={20} color={colors.foreground} />
            </TouchableOpacity>
          ) : (
            <View style={styles.brandRow}>
              <View style={styles.logoBadge}>
                <ShieldCheck size={18} color={colors.primary} />
              </View>
              <Text style={styles.brandName}>ZOHEACA</Text>
            </View>
          )}
          {title && <Text style={styles.title}>{title}</Text>}
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>

        <View style={styles.rightGroup}>
          {showHome && (
            <TouchableOpacity
              style={styles.iconButton}
              onPress={handleGoHome}
              activeOpacity={0.7}
              accessibilityLabel="Home Page"
            >
              <Home size={20} color={colors.foreground} />
            </TouchableOpacity>
          )}

          {showNotification && (
            <TouchableOpacity
              style={styles.iconButton}
              onPress={onNotificationPress || (() => router.push('/notifications'))}
              activeOpacity={0.7}
              accessibilityLabel="Notifications"
            >
              <Bell size={20} color={colors.foreground} />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          )}

          {showSettings && (
            <TouchableOpacity
              style={styles.iconButton}
              onPress={handleOpenSettings}
              activeOpacity={0.7}
              accessibilityLabel="Account and Settings"
            >
              <Settings size={20} color={colors.foreground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <AccountSettingsSheet
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
};


const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  left: {
    flex: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  logoBadge: {
    width: 26,
    height: 26,
    borderRadius: radii.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  brandName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0B2A55',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.foreground,
  },
  subtitle: {
    fontSize: 13,
    color: colors.mutedForeground,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: colors.destructive,
    borderRadius: radii.full,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
});
