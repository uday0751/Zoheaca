import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles, X, CheckCircle2, ShieldCheck } from 'lucide-react-native';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { colors, radii } from '../../src/theme/colors';

export default function WaitlistScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isJoined, setIsJoined] = useState(false);

  const handleSubmit = () => {
    if (!email || !email.includes('@')) {
      alert('Please enter a valid email address');
      return;
    }
    setIsJoined(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>AI Assistant Waitlist</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <X size={20} color={colors.foreground} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.sparkleBox}>
          <Sparkles size={36} color={colors.primary} />
        </View>

        <Text style={styles.title}>Zoheaca AI Health Assistant</Text>
        <Text style={styles.subtitle}>
          Our AI medical assistant is in final clinical validation. Get early access for instant symptom triage, lab report explanations, and prescription guidance.
        </Text>

        {isJoined ? (
          <Card variant="softGreen" style={styles.successCard}>
            <CheckCircle2 size={28} color={colors.primary} style={styles.checkIcon} />
            <Text style={styles.successTitle}>You're on the VIP List!</Text>
            <Text style={styles.successSubtitle}>
              We'll send early beta access instructions to {email} as soon as clinical trials commence.
            </Text>
            <Button
              title="Return to App"
              variant="primary"
              size="sm"
              onPress={() => router.back()}
              style={{ marginTop: 12 }}
            />
          </Card>
        ) : (
          <Card style={styles.formCard}>
            <Input
              label="Email Address"
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <Button
              title="Join VIP Early Access"
              onPress={handleSubmit}
              variant="primary"
              icon={<Sparkles size={16} color="#FFF" />}
            />

            <View style={styles.privacyRow}>
              <ShieldCheck size={14} color={colors.mutedForeground} />
              <Text style={styles.privacyText}>Zero spam. HIPAA & DPDP compliant data handling.</Text>
            </View>
          </Card>
        )}
      </View>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 24,
    alignItems: 'center',
  },
  sparkleBox: {
    width: 72,
    height: 72,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.2)',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.foreground,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colors.mutedForeground,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  formCard: {
    width: '100%',
    padding: 16,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 6,
  },
  privacyText: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  successCard: {
    width: '100%',
    alignItems: 'center',
    padding: 20,
  },
  checkIcon: {
    marginBottom: 8,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 4,
  },
  successSubtitle: {
    fontSize: 13,
    color: colors.foreground,
    textAlign: 'center',
    lineHeight: 18,
  },
});
