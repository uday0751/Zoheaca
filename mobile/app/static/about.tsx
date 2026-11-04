import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Linking,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ShieldCheck,
  Award,
  HeartHandshake,
  Activity,
  Lock,
  Globe,
  Mail,
  Phone,
  FileText,
  Sparkles,
} from 'lucide-react-native';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { colors, radii } from '../../src/theme/colors';

export default function AboutScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>About Zoheaca</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Brand Banner */}
        <Card variant="softGreen" style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <View style={styles.logoBadge}>
              <Activity size={28} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.brandTitle}>Zoheaca Healthcare</Text>
              <Text style={styles.brandSlogan}>Blending Care With Innovation</Text>
            </View>
          </View>
          <Text style={styles.heroDescription}>
            Zoheaca is India’s forward-thinking healthcare platform connecting patients with top-tier accredited hospitals, verified specialist physicians, home diagnostic lab services, and tamper-proof health lockers.
          </Text>
          <View style={styles.tagRow}>
            <Badge label="v1.0.0 Production" variant="success" />
            <Badge label="NABL & NABH Partners" variant="primary" />
            <Badge label="ABDM Compliant" variant="neutral" />
          </View>
        </Card>

        {/* Pillars of Excellence */}
        <Text style={styles.sectionTitle}>Our Core Commitments</Text>

        <View style={styles.pillarGrid}>
          <Card style={styles.pillarCard}>
            <View style={[styles.pillarIcon, { backgroundColor: '#F0FDF4' }]}>
              <ShieldCheck size={22} color={colors.primary} />
            </View>
            <Text style={styles.pillarTitle}>Zero Double Booking</Text>
            <Text style={styles.pillarText}>
              Atomic database row-level locking guarantees your chosen doctor slot is reserved exclusively for you with instant confirmation.
            </Text>
          </Card>

          <Card style={styles.pillarCard}>
            <View style={[styles.pillarIcon, { backgroundColor: '#EFF6FF' }]}>
              <Lock size={22} color={colors.accent} />
            </View>
            <Text style={styles.pillarTitle}>Patient Sovereign Data</Text>
            <Text style={styles.pillarText}>
              All diagnostic records, prescriptions, and medical files remain strictly your property with audit trails of who viewed your data.
            </Text>
          </Card>

          <Card style={styles.pillarCard}>
            <View style={[styles.pillarIcon, { backgroundColor: '#FFFBEB' }]}>
              <Award size={22} color="#F59E0B" />
            </View>
            <Text style={styles.pillarTitle}>Accredited Network</Text>
            <Text style={styles.pillarText}>
              Our clinical panel consists strictly of verified doctors and accredited diagnostic labs meeting national healthcare standards.
            </Text>
          </Card>

          <Card style={styles.pillarCard}>
            <View style={[styles.pillarIcon, { backgroundColor: '#FDF2F8' }]}>
              <HeartHandshake size={22} color="#EC4899" />
            </View>
            <Text style={styles.pillarTitle}>Whole Family Care</Text>
            <Text style={styles.pillarText}>
              Easily manage appointments, preventive health packages, and health timelines for elderly parents, children, and spouses.
            </Text>
          </Card>
        </View>

        {/* Clinical Operations & Helplines */}
        <Text style={styles.sectionTitle}>Contact & Clinical Reach</Text>

        <Card style={styles.contactCard}>
          <TouchableOpacity
            style={styles.contactItem}
            onPress={() => Linking.openURL('mailto:care@zoheaca.com')}
          >
            <Mail size={18} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.contactLabel}>Patient Care Email</Text>
              <Text style={styles.contactVal}>care@zoheaca.com</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.contactDivider} />

          <TouchableOpacity
            style={styles.contactItem}
            onPress={() => Linking.openURL('tel:+918001234567')}
          >
            <Phone size={18} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.contactLabel}>National Care Helpline</Text>
              <Text style={styles.contactVal}>+91 800 123 4567 (Toll Free)</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.contactDivider} />

          <TouchableOpacity
            style={styles.contactItem}
            onPress={() => Linking.openURL('https://zoheaca.com')}
          >
            <Globe size={18} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.contactLabel}>Official Portal</Text>
              <Text style={styles.contactVal}>https://zoheaca.com</Text>
            </View>
          </TouchableOpacity>
        </Card>

        {/* Quick Emergency Banner */}
        <Card variant="outline" style={styles.emergencyCard}>
          <View style={styles.emergencyRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.emergencyTitle}>Critical Medical Emergency?</Text>
              <Text style={styles.emergencySub}>Access 24/7 national ambulances and acute hospital helplines.</Text>
            </View>
            <Button
              title="SOS Helplines"
              size="sm"
              variant="destructive"
              onPress={() => router.push('/static/emergency')}
            />
          </View>
        </Card>

        <View style={styles.footer}>
          <Text style={styles.footerText}>© 2026 Zoheaca Healthcare Private Limited.</Text>
          <Text style={styles.footerSubText}>Designed & Engineered for India’s Digital Healthcare Revolution.</Text>
        </View>
      </ScrollView>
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
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    marginRight: 12,
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.foreground,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  heroCard: {
    padding: 16,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.25)',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.foreground,
  },
  brandSlogan: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
  },
  heroDescription: {
    fontSize: 13,
    color: colors.foreground,
    lineHeight: 20,
    marginBottom: 14,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
    marginTop: 6,
  },
  pillarGrid: {
    gap: 12,
  },
  pillarCard: {
    padding: 14,
  },
  pillarIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  pillarTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 4,
  },
  pillarText: {
    fontSize: 12,
    color: colors.mutedForeground,
    lineHeight: 18,
  },
  contactCard: {
    padding: 16,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactLabel: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  contactVal: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.foreground,
  },
  contactDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  emergencyCard: {
    padding: 14,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    backgroundColor: colors.destructiveLight,
  },
  emergencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  emergencyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.destructive,
    marginBottom: 2,
  },
  emergencySub: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 4,
  },
  footerText: {
    fontSize: 12,
    color: colors.mutedForeground,
    fontWeight: '500',
  },
  footerSubText: {
    fontSize: 11,
    color: colors.mutedForeground,
    textAlign: 'center',
  },
});
