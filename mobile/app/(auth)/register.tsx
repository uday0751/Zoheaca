import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { User, Mail, Lock, Phone, Calendar, ArrowRight, ShieldCheck, Stethoscope, Building2 } from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { SegmentedControl } from '../../src/components/ui/SegmentedControl';
import { colors, radii } from '../../src/theme/colors';
import { authApi } from '../../src/api/auth';
import { useAuthStore } from '../../src/store/authStore';
import { getHomeRouteForRole } from '../../src/lib/roleNavigation';

type RoleOption = 'patient' | 'doctor' | 'hospital';

export default function RegisterScreen() {
  const router = useRouter();
  const loginSuccess = useAuthStore((s) => s.loginSuccess);

  const [role, setRole] = useState<RoleOption>('patient');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');

  // Doctor-specific fields
  const [specialty, setSpecialty] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');

  // Hospital-specific fields
  const [facilityName, setFacilityName] = useState('');
  const [profileType, setProfileType] = useState<'hospital' | 'clinic'>('hospital');
  const [address, setAddress] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('Name, email, and password (min 8 chars) are required.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (role === 'doctor' && !specialty.trim()) {
      setError('Specialization is required for doctor accounts.');
      return;
    }

    if (role === 'hospital' && (!facilityName.trim() || !address.trim())) {
      setError('Facility name and physical address are required.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      let payload: any;
      if (role === 'patient') {
        payload = {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          phone: phone.trim() || undefined,
          dob: dob.trim() || undefined,
          role: 'patient',
        };
      } else if (role === 'doctor') {
        payload = {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          phone: phone.trim() || undefined,
          specialty: specialty.trim(),
          licenseNumber: licenseNumber.trim() || undefined,
          role: 'doctor',
        };
      } else {
        payload = {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          phone: phone.trim() || undefined,
          facilityName: facilityName.trim(),
          profileType,
          address: address.trim(),
          role: 'hospital',
        };
      }

      const data = await authApi.register(payload);
      await loginSuccess(data.accessToken, data.user, data.refreshToken);
      const targetRoute = getHomeRouteForRole(data.user.role);
      router.replace(targetRoute as any);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Registration failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.brandContainer}>
            <View style={styles.logoBadge}>
              <ShieldCheck size={28} color={colors.primary} />
            </View>
            <Text style={styles.brandTitle}>Create Account</Text>
            <Text style={styles.brandTagline}>Join verified Indian healthcare network</Text>
          </View>

          {/* Role Picker Segment */}
          <View style={styles.rolePickerWrap}>
            <SegmentedControl<RoleOption>
              selectedKey={role}
              onChange={(newRole) => {
                setRole(newRole);
                setError(null);
              }}
              options={[
                { key: 'patient', label: 'Patient' },
                { key: 'doctor', label: 'Doctor' },
                { key: 'hospital', label: 'Facility' },
              ]}
            />
          </View>

          <Card style={styles.formCard}>
            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <Input
              label={role === 'hospital' ? 'Administrator Name *' : 'Full Name *'}
              placeholder={role === 'doctor' ? 'e.g. Dr. Sarah Patel' : 'e.g. Aarav Sharma'}
              value={name}
              onChangeText={(val) => { setName(val); setError(null); }}
              leftIcon={<User size={18} color={colors.mutedForeground} />}
            />

            <Input
              label="Email Address *"
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={(val) => { setEmail(val); setError(null); }}
              leftIcon={<Mail size={18} color={colors.mutedForeground} />}
            />

            <Input
              label="Password (min 8 chars) *"
              placeholder="••••••••"
              secureTextEntry
              value={password}
              onChangeText={(val) => { setPassword(val); setError(null); }}
              leftIcon={<Lock size={18} color={colors.mutedForeground} />}
            />

            <Input
              label="Mobile Number (Optional)"
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              leftIcon={<Phone size={18} color={colors.mutedForeground} />}
            />

            {role === 'patient' && (
              <Input
                label="Date of Birth (YYYY-MM-DD)"
                placeholder="1992-06-15"
                value={dob}
                onChangeText={setDob}
                leftIcon={<Calendar size={18} color={colors.mutedForeground} />}
              />
            )}

            {role === 'doctor' && (
              <>
                <Input
                  label="Specialization *"
                  placeholder="e.g. Cardiology, Pediatrics"
                  value={specialty}
                  onChangeText={setSpecialty}
                  leftIcon={<Stethoscope size={18} color={colors.mutedForeground} />}
                />
                <Input
                  label="Medical License Number"
                  placeholder="e.g. MCI-2018-84729"
                  value={licenseNumber}
                  onChangeText={setLicenseNumber}
                  leftIcon={<ShieldCheck size={18} color={colors.mutedForeground} />}
                />
              </>
            )}

            {role === 'hospital' && (
              <>
                <Input
                  label="Facility Name *"
                  placeholder="e.g. Apollo Healthcare Clinic"
                  value={facilityName}
                  onChangeText={setFacilityName}
                  leftIcon={<Building2 size={18} color={colors.mutedForeground} />}
                />
                <Input
                  label="Physical Address *"
                  placeholder="e.g. 102 MG Road, Bengaluru"
                  value={address}
                  onChangeText={setAddress}
                />
              </>
            )}

            <Button
              title="Create Account"
              onPress={handleRegister}
              loading={loading}
              icon={<ArrowRight size={18} color="#FFF" />}
              iconPosition="right"
              style={styles.submitBtn}
            />

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Already have an account?</Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
                <Text style={styles.linkText}>Sign in</Text>
              </TouchableOpacity>
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAF9',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 40,
    paddingBottom: 48,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadge: {
    width: 56,
    height: 56,
    borderRadius: radii.xl,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.foreground,
    letterSpacing: -0.5,
  },
  brandTagline: {
    fontSize: 13,
    color: colors.mutedForeground,
    marginTop: 4,
  },
  rolePickerWrap: {
    marginBottom: 16,
  },
  formCard: {
    padding: 20,
  },
  errorBox: {
    backgroundColor: colors.destructiveLight,
    padding: 12,
    borderRadius: radii.md,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    color: colors.destructive,
    fontSize: 13,
    fontWeight: '600',
  },
  submitBtn: {
    marginTop: 12,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    gap: 6,
  },
  footerText: {
    fontSize: 14,
    color: colors.mutedForeground,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
});
