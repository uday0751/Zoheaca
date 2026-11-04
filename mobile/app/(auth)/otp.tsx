import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { KeyRound, ArrowRight, ArrowLeft } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { colors, radii } from '../../src/theme/colors';
import { authApi } from '../../src/api/auth';
import { useAuthStore } from '../../src/store/authStore';
import { getHomeRouteForRole } from '../../src/lib/roleNavigation';

export default function OtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ destination?: string; purpose?: string }>();
  const destination = params.destination || '';
  const purpose = (params.purpose as any) || 'login';

  const loginSuccess = useAuthStore((s) => s.loginSuccess);

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  const handleVerify = async () => {
    if (!code.trim() || code.trim().length < 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const data = await authApi.verifyOtp(destination, code.trim(), purpose);
      if (data.accessToken && data.user) {
        await loginSuccess(data.accessToken, data.user, data.refreshToken);
        const targetRoute = getHomeRouteForRole(data.user.role);
        router.replace(targetRoute as any);
      } else {
        router.replace('/(auth)/login');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Invalid or expired OTP code.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      await authApi.requestOtp(destination, purpose);
      setResendStatus('A new code has been dispatched.');
      setTimeout(() => setResendStatus(null), 4000);
    } catch {
      setError('Failed to resend OTP. Please wait before trying again.');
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
          <KeyRound size={32} color={colors.primary} />
        </View>

        <Text style={styles.title}>Enter Verification Code</Text>
        <Text style={styles.subtitle}>
          We sent a 6-digit security code to{'\n'}
          <Text style={styles.destText}>{destination}</Text>
        </Text>

        <Card style={styles.card}>
          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {resendStatus && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{resendStatus}</Text>
            </View>
          )}

          <Input
            label="6-Digit OTP Code"
            placeholder="• • • • • •"
            keyboardType="number-pad"
            maxLength={6}
            value={code}
            onChangeText={(val) => { setCode(val); setError(null); }}
            style={styles.otpInput}
          />

          <Button
            title="Verify & Continue"
            onPress={handleVerify}
            loading={loading}
            style={styles.submitBtn}
            icon={<ArrowRight size={16} color="#FFF" />}
            iconPosition="right"
          />

          <TouchableOpacity onPress={handleResend} style={styles.resendRow}>
            <Text style={styles.resendText}>Didn't receive code? Resend OTP</Text>
          </TouchableOpacity>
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
  destText: {
    fontWeight: '700',
    color: colors.foreground,
  },
  card: {
    width: '100%',
    padding: 20,
    borderRadius: radii.lg,
  },
  otpInput: {
    fontSize: 20,
    letterSpacing: 6,
    textAlign: 'center',
  },
  submitBtn: {
    marginTop: 8,
  },
  resendRow: {
    marginTop: 18,
    alignSelf: 'center',
  },
  resendText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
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
  successBox: {
    backgroundColor: colors.successLight,
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.3)',
    borderRadius: radii.md,
    padding: 10,
    marginBottom: 14,
  },
  successText: {
    fontSize: 12,
    color: colors.success,
  },
});
