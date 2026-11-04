import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
  Modal,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Sharing from 'expo-sharing';
import {
  FileText,
  Lock,
  Unlock,
  Upload,
  Share2,
  Download,
  Eye,
  ShieldCheck,
  Trash2,
  Clock,
  User,
  X,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  FileImage,
  Fingerprint,
} from 'lucide-react-native';
import { Header } from '../../src/components/ui/Header';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { colors, radii } from '../../src/theme/colors';
import { documentsApi, DocumentGrant, DocumentAccessLog } from '../../src/api/documents';
import { useAuthStore } from '../../src/store/authStore';
import { MedicalDocument, DocumentType } from '../../src/types';

const CATEGORIES: Array<{ key: string; label: string; type?: DocumentType }> = [
  { key: 'all', label: 'All Files' },
  { key: 'prescription', label: 'Prescriptions', type: 'prescription' },
  { key: 'lab_result', label: 'Lab Reports', type: 'lab_result' },
  { key: 'scan', label: 'Scans & X-Rays', type: 'scan' },
  { key: 'other', label: 'Other', type: 'other' },
];

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function RecordsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();

  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedDocForLogs, setSelectedDocForLogs] = useState<MedicalDocument | null>(null);
  const [selectedDocForShare, setSelectedDocForShare] = useState<MedicalDocument | null>(null);
  const [shareDoctorId, setShareDoctorId] = useState('');
  const [shareSuccessMsg, setShareSuccessMsg] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);

  // Biometric lock state
  const [isBiometricSupported, setIsBiometricSupported] = useState(false);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(true);

  React.useEffect(() => {
    async function checkBiometrics() {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        setIsBiometricSupported(hasHardware && isEnrolled);
      } catch (err) {
        setIsBiometricSupported(false);
      }
    }
    checkBiometrics();
  }, []);

  const handleUnlockVault = async () => {
    try {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Zoheaca Encrypted Vault',
        fallbackLabel: 'Enter Passcode',
      });
      if (res.success) {
        setIsUnlocked(true);
      }
    } catch (err) {
      Alert.alert('Authentication Error', 'Could not authenticate biometrics.');
    }
  };

  const handleToggleBiometrics = async () => {
    if (!isBiometricEnabled) {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Enable Biometric Vault Lock',
      });
      if (res.success) {
        setIsBiometricEnabled(true);
        setIsUnlocked(true);
      }
    } else {
      setIsBiometricEnabled(false);
      setIsUnlocked(true);
    }
  };

  const handleDownloadAndShare = async (doc: MedicalDocument) => {
    try {
      setDownloadingDocId(doc.id);
      const fileName = `${doc.docType}_${doc.id.slice(0, 6)}.${doc.fileMime.includes('pdf') ? 'pdf' : 'jpg'}`;
      const localUri = await documentsApi.downloadDocumentFile(doc.id, fileName);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(localUri, {
          mimeType: doc.fileMime,
          dialogTitle: `Share ${doc.docType.replace('_', ' ')}`,
        });
      } else {
        Alert.alert('Saved to Cache', `Document saved securely: ${localUri}`);
      }
    } catch (err: any) {
      Alert.alert('Download Error', err.message || 'Failed to download document file.');
    } finally {
      setDownloadingDocId(null);
    }
  };

  // Live Query: Medical Documents
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['my-documents'],
    queryFn: () => documentsApi.listMyDocuments(),
    enabled: isAuthenticated && isUnlocked,
  });

  const documents = data?.documents || [];

  const filteredDocs = documents.filter((doc) => {
    if (activeCategory === 'all') return true;
    return doc.docType === activeCategory;
  });

  // Query Access Logs when a document modal is active
  const { data: logsData, isLoading: loadingLogs } = useQuery({
    queryKey: ['doc-access-logs', selectedDocForLogs?.id],
    queryFn: () => documentsApi.getAccessLogs(selectedDocForLogs!.id),
    enabled: !!selectedDocForLogs,
  });

  // Upload Mutation
  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) => documentsApi.uploadDocument(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-documents'] });
      setUploadError(null);
      Alert.alert('Success', 'Document uploaded securely to your medical vault.');
    },
    onError: (err: any) => {
      setUploadError(err.response?.data?.message || 'Upload failed. Only PDF/JPG/PNG up to 10MB allowed.');
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => documentsApi.deleteDocument(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-documents'] });
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to remove document.');
    },
  });

  // Grant Access Mutation
  const grantMutation = useMutation({
    mutationFn: ({ docId, doctorId }: { docId: string; doctorId: string }) =>
      documentsApi.createGrant(docId, doctorId, 72),
    onSuccess: () => {
      setShareSuccessMsg('Temporary 72-hour clinical grant created.');
      setTimeout(() => {
        setShareSuccessMsg(null);
        setSelectedDocForShare(null);
      }, 2500);
    },
    onError: (err: any) => {
      setShareSuccessMsg(err.response?.data?.message || 'Failed to create access grant.');
    },
  });

  const handlePickDocument = async () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }

    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
        copyToCacheDirectory: true,
      });

      if (res.canceled || !res.assets || res.assets.length === 0) return;

      const file = res.assets[0];
      const formData = new FormData();

      // React Native FormData file structure
      formData.append('file', {
        uri: file.uri,
        name: file.name,
        type: file.mimeType || 'application/pdf',
      } as any);

      formData.append('docType', 'document');
      uploadMutation.mutate(formData);
    } catch (err: any) {
      setUploadError('Failed to pick document from storage.');
    }
  };

  // If vault is locked by biometric protection
  if (isBiometricEnabled && !isUnlocked) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Header title="Health Vault" subtitle="End-to-end encrypted medical record locker" showNotification={false} />
        <View style={styles.lockedContainer}>
          <View style={styles.lockBadge}>
            <Lock size={40} color={colors.primary} />
          </View>
          <Text style={styles.lockedTitle}>Vault Protected</Text>
          <Text style={styles.lockedSubtitle}>
            Your medical records are encrypted. Authenticate with your biometrics to decrypt and view records.
          </Text>
          <Button
            title="Unlock with Biometrics"
            onPress={handleUnlockVault}
            icon={<Fingerprint size={18} color="#FFF" />}
            style={{ marginTop: 20 }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header title="Health Vault" subtitle="End-to-end encrypted medical record locker" showNotification={false} />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Security Banner Card */}
        <Card variant="softGreen" style={styles.securityCard}>
          <View style={styles.securityRow}>
            <View style={styles.lockIcon}>
              <Lock size={20} color={colors.primary} />
            </View>
            <View style={styles.securityText}>
              <Text style={styles.securityTitle}>Encrypted Health Locker</Text>
              <Text style={styles.securitySubtitle}>
                DPDP & HIPAA compliant private vault. Only you and authorized physicians can decrypt and review these records.
              </Text>
            </View>
          </View>

          <View style={styles.securityActionsRow}>
            <Button
              title="Upload Record"
              size="sm"
              onPress={handlePickDocument}
              loading={uploadMutation.isPending}
              icon={<Upload size={14} color="#FFF" />}
            />
            {isBiometricSupported && (
              <Button
                title={isBiometricEnabled ? 'Biometrics: On' : 'Biometrics: Off'}
                variant={isBiometricEnabled ? 'primary' : 'outline'}
                size="sm"
                onPress={handleToggleBiometrics}
                icon={<Fingerprint size={14} color={isBiometricEnabled ? '#FFF' : colors.primary} />}
              />
            )}
          </View>
        </Card>

        {uploadError && (
          <View style={styles.errorBox}>
            <AlertCircle size={16} color={colors.destructive} style={{ marginRight: 6 }} />
            <Text style={styles.errorText}>{uploadError}</Text>
          </View>
        )}

        {/* Category Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsScroll}>
          {CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.key;
            return (
              <TouchableOpacity
                key={cat.key}
                onPress={() => setActiveCategory(cat.key)}
                style={[styles.pill, isSelected && styles.pillActive]}
              >
                <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>{cat.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Documents List */}
        {!isAuthenticated ? (
          <EmptyState
            icon={<Lock size={36} color={colors.mutedForeground} />}
            title="Sign in to access your vault"
            description="Your medical documents and lab findings are securely stored under your patient account."
            actionTitle="Sign In"
            onAction={() => router.push('/(auth)/login')}
          />
        ) : isLoading ? (
          <View style={{ gap: 14 }}>
            <Skeleton height={110} borderRadius={radii.lg} />
            <Skeleton height={110} borderRadius={radii.lg} />
            <Skeleton height={110} borderRadius={radii.lg} />
          </View>
        ) : filteredDocs.length === 0 ? (
          <EmptyState
            icon={<FileText size={36} color={colors.mutedForeground} />}
            title="No records in this folder"
            description="Upload clinical prescriptions, discharge summaries, or lab test results for instant access."
            actionTitle="Upload Document"
            onAction={handlePickDocument}
          />
        ) : (
          filteredDocs.map((doc) => {
            const isPdf = doc.fileMime.includes('pdf');
            const isDownloading = downloadingDocId === doc.id;
            return (
              <Card key={doc.id} style={styles.docCard}>
                <View style={styles.docRow}>
                  <View style={[styles.fileIconBox, isPdf ? { backgroundColor: '#FEF2F2' } : null]}>
                    {isPdf ? (
                      <FileSpreadsheet size={22} color="#EF4444" />
                    ) : (
                      <FileImage size={22} color={colors.primary} />
                    )}
                  </View>

                  <View style={styles.docInfo}>
                    <Text style={styles.docTitle} numberOfLines={1}>
                      {doc.docType.replace('_', ' ').toUpperCase()} #{doc.id.slice(0, 6)}
                    </Text>
                    <View style={styles.docMetaRow}>
                      <Badge
                        label={doc.docType.replace('_', ' ')}
                        variant="primary"
                        style={styles.metaBadge}
                      />
                      <Text style={styles.docMeta}>
                        {new Date(doc.createdAt).toLocaleDateString()} • {formatBytes(doc.fileSize)}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => deleteMutation.mutate(doc.id)}
                    style={styles.deleteBtn}
                  >
                    <Trash2 size={16} color={colors.mutedForeground} />
                  </TouchableOpacity>
                </View>

                <View style={styles.docActions}>
                  <Button
                    title="Share / Save"
                    variant="outline"
                    size="sm"
                    loading={isDownloading}
                    onPress={() => handleDownloadAndShare(doc)}
                    icon={<Download size={13} color={colors.primary} />}
                    style={styles.actionBtn}
                    textStyle={styles.actionBtnText}
                  />
                  <Button
                    title="Logs"
                    variant="ghost"
                    size="sm"
                    onPress={() => setSelectedDocForLogs(doc)}
                    icon={<Clock size={13} color={colors.mutedForeground} />}
                    style={styles.actionBtnLogs}
                    textStyle={styles.actionBtnText}
                  />
                  <Button
                    title="Grant Doctor"
                    variant="secondary"
                    size="sm"
                    onPress={() => setSelectedDocForShare(doc)}
                    icon={<Share2 size={13} color={colors.primary} />}
                    style={styles.actionBtn}
                    textStyle={styles.actionBtnText}
                  />
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Access Logs Modal ("Who viewed my record") */}
      <Modal visible={!!selectedDocForLogs} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Record Access Audit Trail</Text>
                <Text style={styles.modalSubtitle}>Every clinical access event is permanently logged.</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedDocForLogs(null)}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            {loadingLogs ? (
              <Skeleton height={80} borderRadius={radii.md} />
            ) : (logsData?.logs || []).length === 0 ? (
              <View style={styles.emptyLogsBox}>
                <ShieldCheck size={28} color={colors.primary} style={{ marginBottom: 6 }} />
                <Text style={styles.emptyLogsTitle}>No External Access Yet</Text>
                <Text style={styles.emptyLogsSubtitle}>Only you have viewed this record so far.</Text>
              </View>
            ) : (
              (logsData?.logs || []).map((log) => (
                <View key={log.id} style={styles.logItem}>
                  <User size={16} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.logAccessor}>{log.accessor?.name || 'Verified Physician'}</Text>
                    <Text style={styles.logTimestamp}>{new Date(log.accessedAt).toLocaleString()}</Text>
                  </View>
                  <Badge label="VIEWED" variant="neutral" />
                </View>
              ))
            )}

            <Button
              title="Close Audit Trail"
              variant="outline"
              size="sm"
              onPress={() => setSelectedDocForLogs(null)}
              style={{ marginTop: 16 }}
            />
          </View>
        </View>
      </Modal>

      {/* Share Document Grant Modal */}
      <Modal visible={!!selectedDocForShare} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Grant Doctor Access</Text>
                <Text style={styles.modalSubtitle}>Create a temporary 72-hour decryption grant.</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedDocForShare(null)}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            {shareSuccessMsg && (
              <View style={styles.successBox}>
                <Text style={styles.successText}>{shareSuccessMsg}</Text>
              </View>
            )}

            <Input
              label="Doctor User ID or License"
              placeholder="e.g. doc_usr_9981"
              value={shareDoctorId}
              onChangeText={setShareDoctorId}
            />

            <Button
              title="Authorize 72-Hour Access"
              onPress={() => {
                if (!shareDoctorId.trim()) {
                  alert('Please enter doctor ID.');
                  return;
                }
                grantMutation.mutate({
                  docId: selectedDocForShare!.id,
                  doctorId: shareDoctorId.trim(),
                });
              }}
              loading={grantMutation.isPending}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 110,
  },
  securityCard: {
    padding: 16,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  lockIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.25)',
  },
  securityText: {
    flex: 1,
  },
  securityTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 2,
  },
  securitySubtitle: {
    fontSize: 12,
    color: colors.mutedForeground,
    lineHeight: 16,
  },
  uploadBtn: {
    alignSelf: 'flex-start',
  },
  securityActionsRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  lockedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  lockBadge: {
    width: 80,
    height: 80,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: 'rgba(22, 163, 74, 0.25)',
  },
  lockedTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.foreground,
    marginBottom: 8,
  },
  lockedSubtitle: {
    fontSize: 14,
    color: colors.mutedForeground,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.destructiveLight,
    padding: 10,
    borderRadius: radii.md,
  },
  errorText: {
    fontSize: 12,
    color: colors.destructive,
    flex: 1,
  },
  pillsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.mutedForeground,
  },
  pillTextActive: {
    color: colors.primary,
  },
  docCard: {
    padding: 14,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  fileIconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  docInfo: {
    flex: 1,
  },
  docTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 3,
  },
  docMeta: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  docMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 3,
    flexWrap: 'wrap',
  },
  metaBadge: {
    paddingVertical: 1,
    paddingHorizontal: 7,
  },
  deleteBtn: {
    padding: 6,
  },
  docActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 10,
    width: '100%',
  },
  actionBtn: {
    flex: 1.15,
    minHeight: 34,
    paddingHorizontal: 4,
  },
  actionBtnLogs: {
    flex: 0.75,
    minHeight: 34,
    paddingHorizontal: 4,
    backgroundColor: colors.surfaceAlt,
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.foreground,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  emptyLogsBox: {
    padding: 24,
    alignItems: 'center',
  },
  emptyLogsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
  },
  emptyLogsSubtitle: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  logItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: 10,
  },
  logAccessor: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.foreground,
  },
  logTimestamp: {
    fontSize: 11,
    color: colors.mutedForeground,
  },
  successBox: {
    backgroundColor: colors.successLight,
    padding: 10,
    borderRadius: radii.md,
    marginBottom: 12,
  },
  successText: {
    fontSize: 12,
    color: colors.success,
  },
});
