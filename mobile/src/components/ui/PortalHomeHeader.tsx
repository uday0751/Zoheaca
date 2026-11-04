import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Settings, Search, SlidersHorizontal, Home } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useAuthStore } from '../../store/authStore';
import { AccountSettingsSheet } from './AccountSettingsSheet';

export interface PortalHomeHeaderProps {
  title: string;
  subtitle: string;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (text: string) => void;
  onSearchSubmit?: () => void;
  onFilterPress?: () => void;
  statusText?: string;
  statusDotColor?: string;
  statusBgColor?: string;
  showSearch?: boolean;
}

export function PortalHomeHeader({
  title,
  subtitle,
  searchPlaceholder = 'Search...',
  searchValue = '',
  onSearchChange,
  onSearchSubmit,
  onFilterPress,
  statusText,
  statusDotColor = '#047857',
  statusBgColor = 'rgba(22, 163, 74, 0.12)',
  showSearch = true,
}: PortalHomeHeaderProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleGoHome = () => {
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

  // Pulse animation for the live status dot
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.25,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [pulseAnim]);

  return (
    <View style={styles.container}>
      {/* Top Greeting & Action Buttons Row */}
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.greetingTitle}>{title}</Text>
          <Text style={styles.greetingSubtitle}>{subtitle}</Text>
        </View>

        <View style={styles.actionsGroup}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleGoHome}
            style={styles.iconBtn}
            accessibilityLabel="Home Page"
          >
            <Home size={20} color={colors.foreground} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/notifications')}
            style={styles.iconBtn}
            accessibilityLabel="Notifications"
          >
            <Bell size={20} color={colors.foreground} />
            {isAuthenticated && <View style={styles.unreadDot} />}
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setSettingsOpen(true)}
            style={styles.iconBtn}
            accessibilityLabel="Account and Settings"
          >
            <Settings size={20} color={colors.foreground} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Live Operational Status Pill Banner */}
      {statusText && (
        <View style={[styles.statusBanner, { backgroundColor: statusBgColor }]}>
          <Animated.View
            style={[
              styles.statusDot,
              { backgroundColor: statusDotColor, transform: [{ scale: pulseAnim }] },
            ]}
          />
          <Text style={[styles.statusText, { color: statusDotColor }]}>
            {statusText}
          </Text>
        </View>
      )}

      {/* Modern Pill Search Bar */}
      {showSearch && (
        <View style={styles.searchBar}>
          <Search size={18} color="#9CA3AF" style={styles.searchIcon} />
          <TextInput
            placeholder={searchPlaceholder}
            value={searchValue}
            onChangeText={onSearchChange}
            onSubmitEditing={onSearchSubmit}
            returnKeyType="search"
            style={styles.searchInput}
            placeholderTextColor="#9CA3AF"
          />
          {onFilterPress && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onFilterPress}
              style={styles.filterBtn}
            >
              <SlidersHorizontal size={15} color="#111827" />
            </TouchableOpacity>
          )}
        </View>
      )}

      <AccountSettingsSheet
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWrap: {
    flex: 1,
    marginRight: 12,
  },
  greetingTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.foreground,
    letterSpacing: -0.3,
  },
  greetingSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
    fontWeight: '500',
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
    alignSelf: 'flex-start',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 28,
    paddingHorizontal: 16,
    height: 48,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
  filterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
  },
});
