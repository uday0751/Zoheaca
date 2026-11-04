import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import { MessageSquare } from 'lucide-react-native';
import { colors } from '../../src/theme/colors';
import { PortalHomeHeader, EmptyState } from '../../src/components/ui';

export default function DoctorMessagesScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <PortalHomeHeader
        title="Clinical Communications"
        subtitle="Secure peer-to-peer physician messaging"
        searchPlaceholder="Search messages & care team..."
      />
      <View style={styles.container}>
        <EmptyState
          title="No Conversations Yet"
          description="Direct secure messaging with hospital staff and care coordinators will appear here."
          icon={<MessageSquare size={36} color={colors.primary} />}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    paddingBottom: 110,
  },
});
