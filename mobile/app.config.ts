import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Zoheaca Healthcare',
  slug: 'zoheaca-mobile',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'zoheaca',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  splash: {
    backgroundColor: '#16A34A',
    resizeMode: 'contain',
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.zoheaca.patient',
    infoPlist: {
      NSFaceIDUsageDescription: 'Use Face ID to secure your medical records vault.',
      NSCameraUsageDescription: 'Use camera to scan prescriptions and health documents.',
      NSPhotoLibraryUsageDescription: 'Select documents and lab reports from your library.',
      NSLocationWhenInUseUsageDescription: 'Find nearby doctors, clinics, and diagnostic labs.',
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#16A34A',
    },
    package: 'com.zoheaca.patient',
    permissions: [
      'USE_BIOMETRIC',
      'USE_FINGERPRINT',
      'CAMERA',
      'READ_EXTERNAL_STORAGE',
      'WRITE_EXTERNAL_STORAGE',
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
    ],
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-document-picker',
      {
        iCloudContainerEnvironment: 'Production',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:6060/api/pg',
    eas: {
      projectId: 'zoheaca-patient-app',
    },
  },
});
