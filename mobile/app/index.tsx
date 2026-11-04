import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { useAuthStore } from '../src/store/authStore';
import { colors } from '../src/theme/colors';
import { getHomeRouteForRole } from '../src/lib/roleNavigation';

export default function AppEntry() {
  const router = useRouter();
  const { isLoading, isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      router.replace('/(auth)/login');
      return;
    }

    const targetRoute = getHomeRouteForRole(user.role);
    router.replace(targetRoute as any);
  }, [isLoading, isAuthenticated, user, router]);

  return (
    <View style={styles.container}>
      <View style={styles.logoBadge}>
        <ShieldCheck size={36} color={colors.primary} />
      </View>
      <Text style={styles.title}>ZOHEACA</Text>
      <Text style={styles.tagline}>Blending Care With Innovation</Text>
      <ActivityIndicator size="small" color={colors.primary} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.foreground,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 13,
    color: colors.mutedForeground,
    marginTop: 4,
    marginBottom: 24,
  },
  loader: {
    marginTop: 8,
  },
});
