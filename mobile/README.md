# Zoheaca Healthcare — Cross-Platform Mobile App (iOS & Android)

> *"Blending Care With Innovation"*

Production-ready cross-platform mobile application for **Zoheaca Healthcare**, engineered with **Expo SDK 52**, **Expo Router v4**, **React Native 0.76 (New Architecture)**, **TanStack Query v5**, and **TypeScript**.

The mobile app connects directly to the existing Express + PostgreSQL (`/api/pg/*`) backend without requiring code rewrites.

---

## 📱 Version 1 Scope: Patient Mobile App

The mobile application is strictly tailored for **Patients** (`role: 'patient'`).
- **Doctor, Hospital, Staff, and Admin Portals** remain on the web application.
- If a doctor or hospital administrator attempts to log into the mobile app, the system alerts them to use the web portal while preventing unauthorized session storage.
- Architecture is modularized so a future Doctor module can be seamlessly added into `src/modules/doctor`.

---

## 🛠 Technology Stack

| Layer | Technology |
|---|---|
| **Framework** | Expo SDK 52 with React Native 0.76 (New Architecture Enabled) |
| **Routing** | Expo Router v4 (File-based, typed routing) |
| **Server State & Caching** | TanStack Query v5 (React Query) |
| **Client State** | Zustand v5 (`useAuthStore`) |
| **Secure Token Storage** | `expo-secure-store` with Web `localStorage` and memory test fallback |
| **HTTP Client** | Axios with Bearer injection, `X-Client: mobile` header, and 401 token refresh |
| **Icons** | Lucide React Native |
| **Forms & Validation** | React Hook Form + Zod |
| **Design Tokens** | Derived from `DESIGN.md` (Primary `#16A34A`, Accent `#0EA5E9`) |

---

## 📂 Directory Structure

```
mobile/
├── app/                          # Expo Router file-based screens
│   ├── _layout.tsx               # Root provider stack (QueryClient, Auth, ErrorBoundary)
│   ├── (auth)/                   # Patient Authentication Suite
│   │   ├── login.tsx             # Email/Password + OTP switcher
│   │   ├── register.tsx          # Full name, email, phone, password registration
│   │   ├── otp.tsx               # 6-digit verification code with timer
│   │   └── forgot-password.tsx   # Password reset request flow
│   ├── (tabs)/                   # 5-Tab Core Patient Shell
│   │   ├── _layout.tsx           # Custom tab bar with branded icons and active indicator
│   │   ├── index.tsx             # Home: Welcome hero, quick services, live specialties
│   │   ├── doctors.tsx           # Live Doctor Discovery: Search, specialty filters, fee sorting
│   │   ├── appointments.tsx      # Appointment Tracker: Upcoming, Completed, Cancelled tabs
│   │   ├── records.tsx           # Health Vault: Encrypted files, upload, access logs
│   │   └── profile.tsx           # Patient Profile: Vitals, dependents, settings, logout
│   ├── appointment/
│   │   ├── book.tsx              # 14-day date picker, live slot fetching, row lock claim
│   │   └── [id].tsx              # Appointment details, status, notes, invoice, reviews
│   ├── labs/index.tsx            # Diagnostic test catalog & booking (Home vs Center)
│   ├── packages/index.tsx         # Preventive health packages catalog & checkout
│   ├── family/index.tsx          # Relational family links (invite, accept, revoke)
│   ├── messages/
│   │   ├── index.tsx             # Active doctor conversations list
│   │   └── [id].tsx              # 3-second live polled clinical chat room
│   ├── notifications/index.tsx   # Notification Center, unread filter, channel preferences
│   ├── payments/index.tsx        # Billing history ledger & payment receipts modal
│   ├── support/index.tsx         # FAQs accordion & live clinical support tickets
│   ├── waitlist/index.tsx        # AI Health Assistant priority early access modal
│   └── static/
│       ├── about.tsx             # About Zoheaca, credentials, ABDM compliance
│       └── emergency.tsx         # 24/7 National and clinical SOS helplines
├── assets/                       # Official Zoheaca icon, adaptive icons, and favicons
├── eas.json                      # EAS Build & Submit configuration (Dev, Preview, Prod)
├── src/
│   ├── api/                      # Strongly-typed API client services
│   │   ├── client.ts             # Axios client with 401 refresh deduplication
│   │   ├── auth.ts               # Login, register, OTP, verify, refresh
│   │   ├── discovery.ts          # Specialties, hospital locations, stats
│   │   ├── doctors.ts            # Doctors list, filter, availability slots
│   │   ├── appointments.ts       # Booking, status patch, notes, invoice
│   │   ├── reviews.ts            # Post-consultation rating & review
│   │   ├── documents.ts          # Health locker vault, presigned upload, audit log
│   │   ├── labs.ts               # Lab test catalog, home sample booking, tracking
│   │   ├── packages.ts           # Preventive health checkup packages
│   │   ├── family.ts             # Family member links & dependent care
│   │   ├── messaging.ts          # Real-time conversations and messages
│   │   ├── notifications.ts      # Push & in-app alerts, channel preferences
│   │   ├── payments.ts           # Payment ledger & lifecycle audit trail
│   │   └── support.ts            # FAQ directory & ticket tracking
│   ├── components/ui/            # Design system component library
│   │   ├── Button.tsx            # Primary, outline, ghost, destructive, soft variants
│   │   ├── Input.tsx             # Accessible inputs with error states and icons
│   │   ├── Card.tsx              # Elevated, outline, softGreen, glass panels
│   │   ├── Badge.tsx             # Status indicators (Success, Warning, Destructive)
│   │   ├── Skeleton.tsx          # Shimmer loading placeholders
│   │   ├── EmptyState.tsx        # Zero-data illustration cards with action buttons
│   │   ├── Header.tsx            # Branded header with unread notifications counter
│   │   └── ErrorBoundary.tsx     # Graceful crash handler with retry
│   ├── lib/storage.ts            # Resilient multi-platform secure storage
│   ├── store/authStore.ts        # Zustand auth state with strict patient role scoping
│   ├── theme/colors.ts           # Design tokens from DESIGN.md
│   ├── theme/typography.ts       # Type scales & font weights
│   ├── types/index.ts            # TypeScript contracts matching PostgreSQL schema
│   └── __tests__/                # Automated unit and integration test suite
│       ├── apiHeaders.test.ts    # Tests X-Client header and Bearer token injection
│       ├── authStore.test.ts     # Tests patient validation and session lifecycle
│       ├── bookingLogic.test.ts  # Tests 14-day slot rolling calendar and conflicts
│       └── tokens.test.ts        # Tests color palette and border radii integrity
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher (v22.x recommended)
- **npm** or **yarn**
- **Expo CLI**: Included with `npx expo`
- **Backend Running**: The Zoheaca PostgreSQL backend (`npm --prefix backend run dev`) listening on `http://localhost:6060`.

### 1. Environment Configuration

Copy the example environment file:
```bash
cp .env.example .env
```

Configure `EXPO_PUBLIC_API_URL` based on your target device:

| Environment | `EXPO_PUBLIC_API_URL` |
|---|---|
| **Web Preview (Localhost)** | `http://localhost:6060/api/pg` |
| **Android Emulator** | `http://10.0.2.2:6060/api/pg` |
| **iOS Simulator** | `http://localhost:6060/api/pg` |
| **Physical Device (Expo Go)** | `http://<YOUR_LAN_IP>:6060/api/pg` (e.g. `http://192.168.1.100:6060/api/pg`) |
| **Staging / Production** | `https://api.zoheaca.com/api/pg` |

---

## 🏃 Running the Application

Navigate to the `mobile/` directory:
```bash
cd mobile
```

### Running Live Web Preview
```bash
npm run web
```
Opens in your browser at `http://localhost:8081`.

### Running on iOS Simulator (macOS only)
```bash
npm run ios
```
*Requires Xcode and iOS Simulator installed.*

### Running on Android Emulator
```bash
npm run android
```
*Requires Android Studio and an active AVD.*

### Running on Physical Devices (iOS / Android)
1. Install **Expo Go** from the Apple App Store or Google Play Store.
2. Run:
   ```bash
   npx expo start
   ```
3. Scan the generated QR code with your phone camera (iOS) or the Expo Go app (Android).
4. *Ensure your phone and computer are connected to the same Wi-Fi network.*

---

## 🧪 Testing & Verification

Run the automated unit and integration tests:
```bash
npm test
```
*Executes all 14 tests across 4 suites covering API headers, Auth store, 14-day booking slots, and design tokens.*

Run strict TypeScript type-checking:
```bash
npm run typecheck
```
*Validates clean compilation with 0 errors across all routes and components.*

---

## 📦 Production Builds (EAS Build)

The project includes pre-configured profiles in `eas.json` for building standalone `.apk`, `.aab` (Google Play), and `.ipa` (Apple App Store) binaries.

### 1. Install EAS CLI
```bash
npm install -g eas-cli
eas login
```

### 2. Build for Android
- **Internal Testing APK**:
  ```bash
  eas build --platform android --profile preview
  ```
- **Google Play App Bundle (AAB)**:
  ```bash
  eas build --platform android --profile production
  ```

### 3. Build for iOS
- **Simulator Build**:
  ```bash
  eas build --platform ios --profile development
  ```
- **App Store Archive (IPA)**:
  ```bash
  eas build --platform ios --profile production
  ```

---

## 🔒 Security & Privacy

1. **Patient Data Sovereignty**: All medical records and diagnostic files stored in the Health Vault are encrypted. Audit trails (`GET /documents/:id/access-logs`) track exactly who viewed any record.
2. **Atomic Row Locking**: Doctor appointment booking uses PostgreSQL transaction locks (`FOR UPDATE`) to prevent simultaneous slot collisions.
3. **Multi-Platform Secure Tokens**: Access and refresh tokens are securely persisted via native OS keychains on iOS/Android (`expo-secure-store`) with AES encryption.

---

## 📄 License
© 2026 Zoheaca Healthcare Private Limited. All rights reserved.
