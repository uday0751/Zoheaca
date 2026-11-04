import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  PhoneCall,
  AlertCircle,
  Building2,
  HeartPulse,
  ShieldAlert,
} from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { colors, radii } from '../../src/theme/colors';

const EMERGENCY_CONTACTS = [
  {
    title: 'National Ambulance SOS',
    number: '108',
    description: 'Free government emergency ambulance service across India',
  },
  {
    title: 'National Emergency Helpline',
    number: '112',
    description: 'All-in-one emergency helpline (Police, Fire, Medical)',
  },
  {
    title: 'Zoheaca Clinical Emergency Hotline',
    number: '+91 800 123 4567',
    description: '24/7 emergency bed coordination & critical ambulance dispatch',
  },
];

export default function EmergencyScreen() {
  const router = useRouter();

  const handleCall = (num: string) => {
    Linking.openURL(`tel:${num.replace(/\s+/g, '')}`);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Emergency Clinical Help</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Urgent Warning Card */}
        <Card style={styles.alertCard}>
          <View style={styles.alertTop}>
            <ShieldAlert size={28} color={colors.destructive} />
            <View style={{ flex: 1 }}>
              <Text style={styles.alertTitle}>Immediate Medical Emergency?</Text>
              <Text style={styles.alertSub}>
                If you are experiencing chest pain, severe shortness of breath, sudden numbness, or heavy trauma, call emergency services immediately.
              </Text>
            </View>
          </View>
        </Card>

        <Text style={styles.sectionTitle}>24/7 Helplines</Text>
        {EMERGENCY_CONTACTS.map((item, idx) => (
          <Card key={idx} style={styles.contactCard}>
            <View style={styles.contactRow}>
              <View style={styles.phoneIconBox}>
                <PhoneCall size={20} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.contactTitle}>{item.title}</Text>
                <Text style={styles.contactNumber}>{item.number}</Text>
                <Text style={styles.contactSub}>{item.description}</Text>
              </View>
            </View>

            <Button
              title={`Call ${item.number}`}
              variant="destructive"
              size="sm"
              onPress={() => handleCall(item.number)}
              icon={<PhoneCall size={14} color="#FFF" />}
              style={styles.callBtn}
            />
          </Card>
        ))}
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  alertCard: {
    backgroundColor: colors.destructiveLight,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    padding: 16,
  },
  alertTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.destructive,
    marginBottom: 4,
  },
  alertSub: {
    fontSize: 12,
    color: colors.foreground,
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    marginTop: 6,
  },
  contactCard: {
    padding: 16,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  phoneIconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: colors.destructive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  contactNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.destructive,
    marginVertical: 2,
  },
  contactSub: {
    fontSize: 12,
    color: colors.mutedForeground,
  },
  callBtn: {
    width: '100%',
  },
});
