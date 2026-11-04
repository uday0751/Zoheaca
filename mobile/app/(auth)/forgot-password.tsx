import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Lock, Mail, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { colors, radii } from '../../src/theme/colors';
import { authApi } from '../../src/api/auth';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleRequestReset = async () => {
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      await authApi.forgotPassword(email.trim().toLowerCase());
      setSent(true);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to submit reset request.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.iconCircle}>
          <Lock size={32} color={colors.primary} />
        </View>

        <Text style={styles.title}>Reset Your Password</Text>
        <Text style={styles.subtitle}>
          Enter your registered patient email address and we will dispatch a password recovery link.
        </Text>

        <Card style={styles.card}>
          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {sent ? (
            <View style={styles.sentContainer}>
              <CheckCircle2 size={36} color={colors.primary} style={{ marginBottom: 12 }} />
              <Text style={styles.sentTitle}>Recovery Email Sent</Text>
              <Text style={styles.sentText}>
                If an account exists for {email}, you will receive a secure password reset link shortly.
              </Text>
              <Button
                title="Return to Sign In"
                variant="primary"
                onPress={() => router.replace('/(auth)/login')}
                style={{ marginTop: 16, width: '100%' }}
              />
            </View>
          ) : (
            <>
              <Input
                label="Email Address"
                placeholder="patient@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={(val) => { setEmail(val); setError(null); }}
                leftIcon={<Mail size={18} color={colors.mutedForeground} />}
              />

              <Button
                title="Send Recovery Instructions"
                onPress={handleRequestReset}
                loading={loading}
                style={styles.submitBtn}
                icon={<ArrowRight size={16} color="#FFF" />}
                iconPosition="right"
              />
            </>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 24,
    alignItems: 'center',
    flexGrow: 1,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.25)',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.foreground,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: colors.mutedForeground,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 24,
  },
  card: {
    width: '100%',
    padding: 20,
    borderRadius: radii.lg,
  },
  submitBtn: {
    marginTop: 8,
  },
  errorBox: {
    backgroundColor: colors.destructiveLight,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: radii.md,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 12,
    color: colors.destructive,
  },
  sentContainer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  sentTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 6,
  },
  sentText: {
    fontSize: 13,
    color: colors.mutedForeground,
    textAlign: 'center',
    lineHeight: 18,
  },
});
