import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Mail,
  Lock,
  ShieldCheck,
  ArrowRight,
  Smartphone,
  User,
  Stethoscope,
  Eye,
  EyeOff,
  Sparkles,
  Check,
  ChevronRight,
  Shield,
  HeartPulse,
  Building2,
} from 'lucide-react-native';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { colors, radii } from '../../src/theme/colors';
import { authApi } from '../../src/api/auth';
import { useAuthStore } from '../../src/store/authStore';
import { getHomeRouteForRole } from '../../src/lib/roleNavigation';

const { width } = Dimensions.get('window');

type LoginRole = 'patient' | 'doctor' | 'hospital' | 'admin';

interface RoleConfig {
  id: LoginRole;
  label: string;
  tagline: string;
  badge: string;
  icon: any;
  placeholder: string;
  testEmail: string;
  testPassword: string;
  primaryColor: string;
  bgLight: string;
  borderActive: string;
  features: string[];
}

const LOGIN_ROLES: RoleConfig[] = [
  {
    id: 'patient',
    label: 'Patient',
    tagline: 'Personal & Family Health',
    badge: 'HEALTH LOCKER',
    icon: User,
    placeholder: 'patient@zoheaca.com',
    testEmail: 'patient@zoheaca.com',
    testPassword: 'Patient@123',
    primaryColor: '#047857',
    bgLight: '#ECFDF5',
    borderActive: '#10B981',
    features: ['Real-Time Booking', 'Encrypted Vault', 'Lab Reports'],
  },
  {
    id: 'doctor',
    label: 'Doctor',
    tagline: 'Clinical Practice & Rx',
    badge: 'CLINICAL PORTAL',
    icon: Stethoscope,
    placeholder: 'doctor@zoheaca.com',
    testEmail: 'doctor@zoheaca.com',
    testPassword: 'Doctor@123',
    primaryColor: '#2563EB',
    bgLight: '#EFF6FF',
    borderActive: '#3B82F6',
    features: ['Patient Queue', 'E-Prescriptions', 'Earnings Report'],
  },
  {
    id: 'hospital',
    label: 'Hospital',
    tagline: 'Facility & Staff Operations',
    badge: 'FACILITY PORTAL',
    icon: Building2,
    placeholder: 'hospital@zoheaca.com',
    testEmail: 'hospital@zoheaca.com',
    testPassword: 'Hospital@123',
    primaryColor: '#0D9488',
    bgLight: '#F0FDFA',
    borderActive: '#14B8A6',
    features: ['Reception Queue', 'Wards & Beds', 'Staff RBAC'],
  },
  {
    id: 'admin',
    label: 'Admin',
    tagline: 'Facility & Platform Audits',
    badge: 'SYSTEM CONTROL',
    icon: ShieldCheck,
    placeholder: 'admin@zoheaca.com',
    testEmail: 'admin@zoheaca.com',
    testPassword: 'Admin@123',
    primaryColor: '#B45309',
    bgLight: '#FFFBEB',
    borderActive: '#F59E0B',
    features: ['MD Verification', 'User Controls', 'Security Logs'],
  },
];

// Interactive Card for Role Selection with spring scale
function RoleCardItem({
  role,
  isSelected,
  onSelect,
}: {
  role: RoleConfig;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const Icon = role.icon;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.94,
      useNativeDriver: true,
      speed: 35,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 35,
      bounciness: 6,
    }).start();
  };

  return (
    <Pressable
      onPress={onSelect}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={{ flex: 1, height: 118 }}
    >
      <Animated.View
        style={[
          styles.roleCard,
          isSelected && [
            styles.roleCardSelected,
            { borderColor: role.borderActive, backgroundColor: role.bgLight },
          ],
          { transform: [{ scale }] },
        ]}
      >
        {isSelected && (
          <View style={[styles.activeCheckPill, { backgroundColor: role.primaryColor }]}>
            <Check size={11} color="#FFFFFF" strokeWidth={3} />
          </View>
        )}

        <View
          style={[
            styles.roleIconBox,
            { backgroundColor: isSelected ? '#FFFFFF' : '#F1F5F9' },
          ]}
        >
          <Icon
            size={20}
            color={isSelected ? role.primaryColor : '#64748B'}
            strokeWidth={isSelected ? 2.5 : 2}
          />
        </View>

        <Text
          style={[
            styles.roleCardLabel,
            isSelected && { color: role.primaryColor, fontWeight: '800' },
          ]}
          numberOfLines={1}
        >
          {role.label}
        </Text>

        <Text style={styles.roleCardBadge}>{role.badge}</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function LoginScreen() {
  const router = useRouter();
  const loginSuccess = useAuthStore((s) => s.loginSuccess);

  const [selectedRole, setSelectedRole] = useState<LoginRole>('patient');
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [email, setEmail] = useState('patient@zoheaca.com');
  const [password, setPassword] = useState('Patient@123');
  const [showPassword, setShowPassword] = useState(false);
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const floatAnim1 = useRef(new Animated.Value(0)).current;
  const floatAnim2 = useRef(new Animated.Value(0)).current;
  const pulseOrbAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Entrance animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // Subtle pulsing loop on brand badge
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoop.start();

    // Floating animation 1 (gentle bobbing)
    const floatLoop1 = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim1, {
          toValue: 14,
          duration: 2600,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim1, {
          toValue: 0,
          duration: 2600,
          useNativeDriver: true,
        }),
      ]),
    );
    floatLoop1.start();

    // Floating animation 2 (counter-bobbing)
    const floatLoop2 = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim2, {
          toValue: -16,
          duration: 3200,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim2, {
          toValue: 0,
          duration: 3200,
          useNativeDriver: true,
        }),
      ]),
    );
    floatLoop2.start();

    // Pulse large orbs
    const orbLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseOrbAnim, {
          toValue: 1.12,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseOrbAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }),
      ]),
    );
    orbLoop.start();

    return () => {
      pulseLoop.stop();
      floatLoop1.stop();
      floatLoop2.stop();
      orbLoop.stop();
    };
  }, []);

  const currentRole = LOGIN_ROLES.find((r) => r.id === selectedRole) || LOGIN_ROLES[0];

  const handlePasswordLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please provide your email address and password.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const data = await authApi.login({ email: email.trim().toLowerCase(), password });
      await loginSuccess(data.accessToken, data.user, data.refreshToken);
      const targetRoute = getHomeRouteForRole(data.user.role);
      router.replace(targetRoute as any);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Login failed. Please verify credentials.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async () => {
    if (!phoneOrEmail.trim()) {
      setError('Please enter your registered mobile number or email.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      await authApi.requestOtp(phoneOrEmail.trim(), 'login');
      router.push({
        pathname: '/(auth)/otp',
        params: { destination: phoneOrEmail.trim(), purpose: 'login' },
      });
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to send OTP code.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const animateButtonPress = () => {
    Animated.sequence([
      Animated.timing(buttonScale, {
        toValue: 0.96,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScale, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Colorful Floating Orbs & Crisp Decorative Dots Background */}
      <View style={styles.backgroundDotsContainer} pointerEvents="none">
        {/* Large Glowing Ambient Orbs */}
        <Animated.View
          style={[
            styles.glowOrb,
            styles.glowOrbEmerald,
            { transform: [{ scale: pulseOrbAnim }, { translateY: floatAnim1 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.glowOrb,
            styles.glowOrbSapphire,
            { transform: [{ scale: pulseOrbAnim }, { translateY: floatAnim2 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.glowOrb,
            styles.glowOrbAmber,
            { transform: [{ translateY: floatAnim2 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.glowOrb,
            styles.glowOrbPink,
            { transform: [{ translateY: floatAnim1 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.glowOrb,
            styles.glowOrbTeal,
            { transform: [{ translateY: floatAnim2 }] },
          ]}
        />

        {/* Crisp Colorful Floating Dots with Glowing Halos */}
        <Animated.View
          style={[
            styles.crispDot,
            styles.dotEmerald,
            { top: 75, left: 24, transform: [{ translateY: floatAnim1 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.crispDot,
            styles.dotSky,
            { top: 50, right: 28, transform: [{ translateY: floatAnim2 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.crispDot,
            styles.dotAmber,
            { top: 180, left: 16, transform: [{ translateY: floatAnim2 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.crispDot,
            styles.dotViolet,
            { top: 220, right: 20, transform: [{ translateY: floatAnim1 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.crispDot,
            styles.dotMagenta,
            { top: 380, left: 12, transform: [{ translateY: floatAnim1 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.crispDot,
            styles.dotLime,
            { top: 520, right: 18, transform: [{ translateY: floatAnim2 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.crispDot,
            styles.dotCoral,
            { top: 660, left: 26, transform: [{ translateY: floatAnim2 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.crispDot,
            styles.dotCyan,
            { top: 720, right: 30, transform: [{ translateY: floatAnim1 }] },
          ]}
        />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            {/* Brand Header */}
            <View style={styles.brandContainer}>
              <Animated.View style={[styles.logoBadge, { transform: [{ scale: pulseAnim }] }]}>
                <ShieldCheck size={28} color={currentRole.primaryColor} strokeWidth={2.4} />
              </Animated.View>
              <Text style={styles.brandTitle}>ZOHEACA</Text>
              <Text style={styles.brandTagline}>Blending Care With Innovation</Text>

              <View style={styles.complianceTag}>
                <View style={styles.greenLiveDot} />
                <Text style={styles.complianceText}>SECURE PG POSTGRESQL PLATFORM</Text>
              </View>
            </View>

            {/* Role Cards Selector */}
            <View style={styles.roleSection}>
              <View style={styles.roleHeaderRow}>
                <Text style={styles.roleSectionTitle}>Choose Portal Role</Text>
                <Text style={styles.roleSectionSub}>Select how you want to sign in</Text>
              </View>

              <View style={styles.roleRow}>
                {LOGIN_ROLES.map((r) => (
                  <RoleCardItem
                    key={r.id}
                    role={r}
                    isSelected={selectedRole === r.id}
                    onSelect={() => {
                      setSelectedRole(r.id);
                      setEmail(r.testEmail);
                      setPassword(r.testPassword);
                      setError(null);
                    }}
                  />
                ))}
              </View>

              {/* Dynamic Feature Highlights & Test Account for selected role */}
              <View style={[styles.roleFeaturesCard, { borderColor: currentRole.borderActive, backgroundColor: currentRole.bgLight }]}>
                <View style={styles.featurePillsRow}>
                  {currentRole.features.map((feat, idx) => (
                    <View key={idx} style={styles.featurePill}>
                      <View style={[styles.pillDot, { backgroundColor: currentRole.primaryColor }]} />
                      <Text style={[styles.featurePillText, { color: currentRole.primaryColor }]}>{feat}</Text>
                    </View>
                  ))}
                </View>

                {/* Live Test Account Quick-Fill */}
                <TouchableOpacity
                  style={styles.testAccountBox}
                  onPress={() => {
                    setEmail(currentRole.testEmail);
                    setPassword(currentRole.testPassword);
                    setError(null);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.testAccountLeft}>
                    <Sparkles size={14} color={currentRole.primaryColor} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.testAccountTitle, { color: currentRole.primaryColor }]}>
                        {currentRole.label} Test ID: {currentRole.testEmail}
                      </Text>
                      <Text style={styles.testAccountPass}>
                        Password: {currentRole.testPassword} (Ready to test)
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.fillTag, { backgroundColor: currentRole.primaryColor }]}>
                    <Text style={styles.fillTagText}>Auto-filled</Text>
                  </View>
                </TouchableOpacity>

                {/* Staff RBAC account hint if hospital */}
                {selectedRole === 'hospital' && (
                  <TouchableOpacity
                    style={styles.staffAccountRow}
                    onPress={() => {
                      setEmail('staff@zoheaca.com');
                      setPassword('Staff@123');
                      setError(null);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.staffAccountText}>
                      Or test with <Text style={{ fontWeight: '800', color: currentRole.primaryColor }}>Staff Account</Text> (Receptionist): staff@zoheaca.com / Staff@123
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Main Interactive Login Form Card */}
            <View style={styles.formCard}>
              {/* Mode Toggle: Password vs OTP */}
              <View style={styles.modeContainer}>
                <TouchableOpacity
                  onPress={() => {
                    setMode('password');
                    setError(null);
                  }}
                  style={[styles.modeBtn, mode === 'password' && styles.modeBtnActive]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.modeBtnText, mode === 'password' && styles.modeBtnTextActive]}>
                    Password Login
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setMode('otp');
                    setError(null);
                  }}
                  style={[styles.modeBtn, mode === 'otp' && styles.modeBtnActive]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.modeBtnText, mode === 'otp' && styles.modeBtnTextActive]}>
                    Mobile / OTP
                  </Text>
                </TouchableOpacity>
              </View>

              {error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {mode === 'password' ? (
                <View style={{ gap: 14 }}>
                  <Input
                    label="Email Address"
                    placeholder={currentRole.placeholder}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={(val) => {
                      setEmail(val);
                      setError(null);
                    }}
                    leftIcon={<Mail size={18} color="#64748B" />}
                  />

                  <View style={{ position: 'relative' }}>
                    <Input
                      label="Password"
                      placeholder="Enter your confidential password"
                      secureTextEntry={!showPassword}
                      value={password}
                      onChangeText={(val) => {
                        setPassword(val);
                        setError(null);
                      }}
                      leftIcon={<Lock size={18} color="#64748B" />}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      style={styles.eyeIconBtn}
                      activeOpacity={0.7}
                    >
                      {showPassword ? (
                        <EyeOff size={18} color="#64748B" />
                      ) : (
                        <Eye size={18} color="#64748B" />
                      )}
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    onPress={() => router.push('/(auth)/forgot-password')}
                    style={styles.forgotLink}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.forgotText, { color: currentRole.primaryColor }]}>
                      Forgot Password?
                    </Text>
                  </TouchableOpacity>

                  <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                    <TouchableOpacity
                      onPress={() => {
                        animateButtonPress();
                        handlePasswordLogin();
                      }}
                      disabled={loading}
                      style={[
                        styles.heroSubmitBtn,
                        { backgroundColor: currentRole.primaryColor },
                        loading && { opacity: 0.8 },
                      ]}
                      activeOpacity={0.9}
                    >
                      <Text style={styles.heroSubmitBtnText}>
                        {loading ? 'Authenticating...' : `Sign In as ${currentRole.label}`}
                      </Text>
                      <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.5} />
                    </TouchableOpacity>
                  </Animated.View>
                </View>
              ) : (
                <View style={{ gap: 14 }}>
                  <Input
                    label="Mobile Number or Registered Email"
                    placeholder="+91 9876543210 or user@example.com"
                    autoCapitalize="none"
                    value={phoneOrEmail}
                    onChangeText={(val) => {
                      setPhoneOrEmail(val);
                      setError(null);
                    }}
                    leftIcon={<Smartphone size={18} color="#64748B" />}
                    helperText="We will send an encrypted 6-digit verification code."
                  />

                  <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                    <TouchableOpacity
                      onPress={() => {
                        animateButtonPress();
                        handleRequestOtp();
                      }}
                      disabled={loading}
                      style={[
                        styles.heroSubmitBtn,
                        { backgroundColor: currentRole.primaryColor },
                        loading && { opacity: 0.8 },
                      ]}
                      activeOpacity={0.9}
                    >
                      <Text style={styles.heroSubmitBtnText}>
                        {loading ? 'Sending OTP...' : 'Send Verification Code'}
                      </Text>
                      <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.5} />
                    </TouchableOpacity>
                  </Animated.View>
                </View>
              )}

              {/* Bottom Registration CTA */}
              <View style={styles.registerContainer}>
                <Text style={styles.registerLabel}>New to Zoheaca?</Text>
                <TouchableOpacity
                  onPress={() => router.push('/(auth)/register')}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.registerLink, { color: currentRole.primaryColor }]}>
                    Create Account
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Guest Entry & Reassurance */}
            <View style={styles.footerRow}>
              <TouchableOpacity
                onPress={() => router.replace('/(tabs)')}
                style={styles.guestLink}
                activeOpacity={0.7}
              >
                <Text style={styles.guestLinkText}>Continue to Home as Guest</Text>
                <ChevronRight size={14} color="#64748B" />
              </TouchableOpacity>

              <View style={styles.trustBadge}>
                <Shield size={12} color="#94A3B8" />
                <Text style={styles.trustText}>256-bit Encryption • DPDP Compliant</Text>
              </View>
            </View>
          </Animated.View>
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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    justifyContent: 'center',
    flexGrow: 1,
  },
  backgroundDotsContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  glowOrb: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.35,
  },
  glowOrbEmerald: {
    top: -40,
    left: -50,
    width: 230,
    height: 230,
    backgroundColor: '#34D399',
  },
  glowOrbSapphire: {
    top: 50,
    right: -60,
    width: 220,
    height: 220,
    backgroundColor: '#60A5FA',
  },
  glowOrbAmber: {
    top: 300,
    left: -60,
    width: 190,
    height: 190,
    backgroundColor: '#FBBF24',
  },
  glowOrbPink: {
    top: 480,
    right: -50,
    width: 210,
    height: 210,
    backgroundColor: '#F472B6',
  },
  glowOrbTeal: {
    bottom: -60,
    left: 40,
    width: 230,
    height: 230,
    backgroundColor: '#2DD4BF',
  },
  crispDot: {
    position: 'absolute',
    borderRadius: 99,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 3,
  },
  dotEmerald: {
    width: 16,
    height: 16,
    backgroundColor: '#10B981',
  },
  dotSky: {
    width: 18,
    height: 18,
    backgroundColor: '#0284C7',
  },
  dotAmber: {
    width: 20,
    height: 20,
    backgroundColor: '#F59E0B',
  },
  dotViolet: {
    width: 17,
    height: 17,
    backgroundColor: '#8B5CF6',
  },
  dotMagenta: {
    width: 22,
    height: 22,
    backgroundColor: '#EC4899',
  },
  dotLime: {
    width: 16,
    height: 16,
    backgroundColor: '#84CC16',
  },
  dotCoral: {
    width: 18,
    height: 18,
    backgroundColor: '#F43F5E',
  },
  dotCyan: {
    width: 20,
    height: 20,
    backgroundColor: '#06B6D4',
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: 1.2,
  },
  brandTagline: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  complianceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  greenLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  complianceText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  roleSection: {
    marginBottom: 18,
  },
  roleHeaderRow: {
    alignItems: 'center',
    marginBottom: 12,
  },
  roleSectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  roleSectionSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'stretch',
  },
  roleCard: {
    flex: 1,
    height: 118,
    minHeight: 118,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    position: 'relative',
  },
  roleCardSelected: {
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  activeCheckPill: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleIconBox: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  roleCardLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
  },
  roleCardBadge: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#94A3B8',
    marginTop: 2,
    letterSpacing: 0.3,
    textAlign: 'center',
    height: 24,
    lineHeight: 12,
  },
  roleFeaturesCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginTop: 10,
  },
  featurePillsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pillDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  featurePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  testAccountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  testAccountLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  testAccountTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  testAccountPass: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  fillTag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    marginLeft: 6,
  },
  fillTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  staffAccountRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    paddingVertical: 2,
  },
  staffAccountText: {
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 4,
  },
  modeContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 16,
    padding: 4,
    marginBottom: 18,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 12,
  },
  modeBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  modeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  modeBtnTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
    textAlign: 'center',
  },
  eyeIconBtn: {
    position: 'absolute',
    right: 14,
    top: 36,
    padding: 4,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: 4,
  },
  forgotText: {
    fontSize: 12,
    fontWeight: '700',
  },
  heroSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
    marginTop: 6,
  },
  heroSubmitBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  registerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  registerLabel: {
    fontSize: 13,
    color: '#64748B',
  },
  registerLink: {
    fontSize: 13,
    fontWeight: '800',
  },
  footerRow: {
    alignItems: 'center',
    marginTop: 20,
    gap: 10,
  },
  guestLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  guestLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trustText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
  },
});
