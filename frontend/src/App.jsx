import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './routes/ProtectedRoute';
import Landing from './pages/Landing';
import RoleSelectionLogin from './pages/auth/RoleSelectionLogin';
import RoleSelectionSignUp from './pages/auth/RoleSelectionSignUp';
import PatientSignUp from './pages/auth/PatientSignUp';
import PatientLogin from './pages/auth/PatientLogin';
import DoctorSignUp from './pages/auth/DoctorSignUp';
import DoctorLogin from './pages/auth/DoctorLogin';
import HospitalSignUp from './pages/auth/HospitalSignUp';
import HospitalLogin from './pages/auth/HospitalLogin';
import AdminLogin from './pages/auth/AdminLogin';
import Dashboard from './pages/patient/Dashboard';
import FindDoctors from './pages/patient/FindDoctors';
import Hospitals from './pages/patient/Hospitals';
import LabTests from './pages/patient/LabTests';
import DiscoverDoctors from './pages/DiscoverDoctors';
import DiscoverHospitals from './pages/DiscoverHospitals';
import DiscoverLabs from './pages/DiscoverLabs';
import HealthRecords from './pages/patient/HealthRecords';
import HealthPackages from './pages/patient/HealthPackages';
import FamilyHealthcare from './pages/patient/FamilyHealthcare';
import AIHealthAssistant from './pages/patient/AIHealthAssistant';
import MyAppointments from './pages/patient/MyAppointments';
import PaymentsBilling from './pages/patient/PaymentsBilling';
import HelpCenter from './pages/patient/HelpCenter';
import ContactUs from './pages/patient/ContactUs';
import EmergencyHelp from './pages/patient/EmergencyHelp';
import PatientReviews from './pages/patient/PatientReviews';
import PatientComingSoon from './pages/patient/PatientComingSoon';
import MedicalRecords from './pages/patient/MedicalRecords';
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorAppointments from './pages/doctor/DoctorAppointments';
import DoctorPatients from './pages/doctor/DoctorPatients';
import DoctorPatientDetail from './pages/doctor/DoctorPatientDetail';
import DoctorProfile from './pages/doctor/DoctorProfile';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminHospitals from './pages/admin/AdminHospitals';
import AdminSecurity from './pages/admin/AdminSecurity';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminActivityCentre from './pages/admin/AdminActivityCentre';
import AdminStaff from './pages/admin/AdminStaff';
import AdminDoctors from './pages/admin/AdminDoctors';
import AdminVerifications from './pages/admin/AdminVerifications';
import AdminAppointments from './pages/admin/AdminAppointments';
import AdminMessaging from './pages/admin/AdminMessaging';
import AdminNotifications from './pages/admin/AdminNotifications';
import AdminPayments from './pages/admin/AdminPayments';
import AdminSupport from './pages/admin/AdminSupport';
import AdminExports from './pages/admin/AdminExports';
import AdminContent from './pages/admin/AdminContent';
import AdminRoles from './pages/admin/AdminRoles';
import AdminSettings from './pages/admin/AdminSettings';
import AdminPlaceholder from './pages/admin/AdminPlaceholder';
import {
  Activity,
  UserCheck,
  Stethoscope,
  BadgeCheck,
  Calendar,
  MessageSquare,
  Bell,
  CreditCard,
  LifeBuoy,
  DownloadCloud,
  FileCode,
  ShieldAlert,
  Settings,
} from 'lucide-react';
import HospitalDashboard from './pages/hospital/HospitalDashboard';
import HospitalAppointments from './pages/hospital/HospitalAppointments';
import HospitalPatients from './pages/hospital/HospitalPatients';
import HospitalDoctors from './pages/hospital/HospitalDoctors';
import HospitalDepartments from './pages/hospital/HospitalDepartments';
import HospitalReception from './pages/hospital/HospitalReception';
import HospitalAdmissions from './pages/hospital/HospitalAdmissions';
import HospitalBeds from './pages/hospital/HospitalBeds';
import HospitalConsultations from './pages/hospital/HospitalConsultations';
import HospitalPrescriptions from './pages/hospital/HospitalPrescriptions';
import HospitalLabReports from './pages/hospital/HospitalLabReports';
import HospitalMedicalRecords from './pages/hospital/HospitalMedicalRecords';
import HospitalBilling from './pages/hospital/HospitalBilling';
import HospitalPayments from './pages/hospital/HospitalPayments';
import HospitalReports from './pages/hospital/HospitalReports';
import HospitalAvailability from './pages/hospital/HospitalAvailability';
import HospitalSettings from './pages/hospital/HospitalSettings';
import HospitalHelp from './pages/hospital/HospitalHelp';
import AddDoctor from './pages/hospital/AddDoctor';
import DoctorDetail from './pages/hospital/DoctorDetail';
import HospitalStaff from './pages/hospital/HospitalStaff';
import HospitalActivityLogs from './pages/hospital/HospitalActivityLogs';
import AddStaff from './pages/hospital/AddStaff';
import StaffDetail from './pages/hospital/StaffDetail';
import HospitalLayout from './pages/hospital/HospitalLayout';
import HospitalModulePlaceholder from './pages/hospital/HospitalModulePlaceholder';
import ComingSoon from './components/ComingSoon';
import NotificationsPage from './pages/NotificationsPage';
import ScrollToTop from './components/ScrollToTop';

export default function App() {
  const isDoctorPortalPort = typeof window !== 'undefined' && window.location.port === '5174';
  const isHospitalPortalPort = typeof window !== 'undefined' && window.location.port === '5175';
  const isAdminPortalPort = typeof window !== 'undefined' && window.location.port === '5176';

  return (
    <div className="min-h-screen">
      <ScrollToTop />
      <Routes>
        <Route
          path="/"
          element={
            isAdminPortalPort ? (
              <Navigate to="/admin" replace />
            ) : isHospitalPortalPort ? (
              <Navigate to="/hospital" replace />
            ) : isDoctorPortalPort ? (
              <Navigate to="/doctor" replace />
            ) : (
              <Landing />
            )
          }
        />
        <Route path="/find-doctors" element={<FindDoctors />} />
        <Route path="/doctors" element={<FindDoctors />} />
        <Route path="/hospitals" element={<Hospitals />} />
        <Route path="/lab-tests" element={<LabTests />} />
        {/* Public provider-discovery search (Home page's Doctors/Hospitals/
            Labs & Tests tabs) — a real, source-attributed directory, distinct
            from the above pages which browse Zoheaca's own registered/
            bookable doctors and onboarded hospital tenants. */}
        <Route path="/search/doctors" element={<DiscoverDoctors />} />
        <Route path="/search/hospitals" element={<DiscoverHospitals />} />
        <Route path="/search/labs" element={<DiscoverLabs />} />
        <Route path="/health-records" element={<HealthRecords />} />
        <Route path="/medical-records" element={<HealthRecords />} />
        <Route path="/health-packages" element={<HealthPackages />} />
        <Route path="/packages" element={<HealthPackages />} />
        <Route path="/family-healthcare" element={<FamilyHealthcare />} />
        <Route path="/family-health" element={<FamilyHealthcare />} />
        <Route path="/ai-health-assistant" element={<AIHealthAssistant />} />
        <Route path="/ai-health" element={<AIHealthAssistant />} />
        <Route path="/ai-health-tools" element={<AIHealthAssistant />} />
        <Route path="/appointments" element={<MyAppointments />} />
        <Route path="/my-appointments" element={<MyAppointments />} />
        <Route path="/payments" element={<PaymentsBilling />} />
        <Route path="/billing" element={<PaymentsBilling />} />
        <Route path="/payments-and-billing" element={<PaymentsBilling />} />
        <Route path="/help-center" element={<HelpCenter />} />
        <Route path="/help" element={<HelpCenter />} />
        <Route path="/contact" element={<ContactUs />} />
        <Route path="/contact-us" element={<ContactUs />} />
        <Route path="/emergency" element={<EmergencyHelp />} />
        <Route path="/emergency-help" element={<EmergencyHelp />} />
        <Route path="/reviews" element={<PatientReviews />} />
        <Route path="/patient-reviews" element={<PatientReviews />} />
        <Route path="/about" element={<PatientComingSoon title="About Zoheaca Healthcare" description="Connecting patients, doctors, and hospitals on India's unified healthcare network." icon="info" />} />
        <Route path="/careers" element={<PatientComingSoon title="Careers at Zoheaca" description="Join our team building the future of healthcare." icon="work" />} />
        <Route path="/blog" element={<PatientComingSoon title="Zoheaca Health Insights & Blog" description="Medical articles, wellness tips, and healthcare updates." icon="article" />} />
        <Route path="/partner" element={<PatientComingSoon title="Partner With Zoheaca" description="Onboard your hospital, clinic, or diagnostic laboratory." icon="handshake" />} />
        {/* Role-Based Authentication & Registration */}
        <Route path="/signup" element={<RoleSelectionSignUp />} />
        <Route path="/register" element={<RoleSelectionSignUp />} />
        <Route path="/login" element={<RoleSelectionLogin />} />

        {/* Dedicated Role-Based Portal Routes */}
        <Route path="/patient/login" element={<PatientLogin />} />
        <Route path="/patient/signup" element={<PatientSignUp />} />
        <Route path="/doctor/login" element={<DoctorLogin />} />
        <Route path="/doctor/signup" element={<DoctorSignUp />} />
        <Route path="/hospital/login" element={<HospitalLogin />} />
        <Route path="/hospital/signup" element={<HospitalSignUp />} />
        <Route path="/admin/login" element={<AdminLogin />} />

        <Route element={<ProtectedRoute allowedRoles={['patient']} redirectTo="/patient/login" />}>
          <Route path="/patient" element={<Navigate to="/patient/dashboard" replace />} />
          <Route path="/patient/dashboard" element={<Dashboard />} />
          <Route path="/patient/doctors" element={<FindDoctors />} />
          <Route path="/patient/find-doctors" element={<FindDoctors />} />
          <Route path="/patient/hospitals" element={<Hospitals />} />
          <Route path="/patient/lab-tests" element={<LabTests />} />
          <Route path="/patient/lab-reports" element={<HealthRecords defaultTab="lab" />} />
          <Route path="/patient/health-records" element={<HealthRecords />} />
          <Route path="/patient/medical-records" element={<HealthRecords />} />
          <Route path="/patient/prescriptions" element={<HealthRecords defaultTab="prescriptions" />} />
          <Route path="/patient/health-packages" element={<HealthPackages />} />
          <Route path="/patient/packages" element={<HealthPackages />} />
          <Route path="/patient/family-healthcare" element={<FamilyHealthcare />} />
          <Route path="/patient/family-health" element={<FamilyHealthcare />} />
          <Route path="/patient/ai-health-assistant" element={<AIHealthAssistant />} />
          <Route path="/patient/ai-health" element={<AIHealthAssistant />} />
          <Route path="/patient/ai-health-tools" element={<AIHealthAssistant />} />

          <Route path="/patient/appointments" element={<MyAppointments />} />
          <Route path="/patient/my-appointments" element={<MyAppointments />} />
          <Route path="/patient/billing" element={<PaymentsBilling />} />
          <Route path="/patient/payments" element={<PaymentsBilling />} />
          <Route path="/patient/reviews" element={<PatientReviews />} />
          <Route path="/patient/patient-reviews" element={<PatientReviews />} />
          <Route
            path="/patient/settings"
            element={<PatientComingSoon title="Settings are coming soon" icon="settings" />}
          />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['patient', 'doctor', 'hospital', 'staff', 'admin']} />}>
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/patient/notifications" element={<NotificationsPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
          <Route path="/doctor" element={<DoctorDashboard />} />
          <Route path="/doctor/appointments" element={<DoctorAppointments />} />
          <Route path="/doctor/patients" element={<DoctorPatients />} />
          <Route path="/doctor/patients/:id" element={<DoctorPatientDetail />} />
          <Route path="/doctor/profile" element={<DoctorProfile />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/activity" element={<AdminActivityCentre />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/staff" element={<AdminStaff />} />
          <Route path="/admin/doctors" element={<AdminDoctors />} />
          <Route path="/admin/hospitals" element={<AdminHospitals />} />
          <Route path="/admin/verifications" element={<AdminVerifications />} />
          <Route path="/admin/appointments" element={<AdminAppointments />} />
          <Route path="/admin/messaging" element={<AdminMessaging />} />
          <Route path="/admin/notifications" element={<AdminNotifications />} />
          <Route path="/admin/payments" element={<AdminPayments />} />
          <Route path="/admin/support" element={<AdminSupport />} />
          <Route path="/admin/analytics" element={<AdminAnalytics />} />
          <Route path="/admin/exports" element={<AdminExports />} />
          <Route path="/admin/content" element={<AdminContent />} />
          <Route path="/admin/roles" element={<AdminRoles />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/security" element={<AdminSecurity />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['hospital', 'staff']} />}>
          <Route path="/hospital" element={<HospitalDashboard />} />
          <Route path="/hospital/appointments" element={<HospitalAppointments />} />
          <Route path="/hospital/patients" element={<HospitalPatients />} />
          <Route path="/hospital/doctors" element={<HospitalDoctors />} />
          <Route path="/hospital/doctors/add" element={<AddDoctor />} />
          <Route path="/hospital/doctors/:id" element={<DoctorDetail />} />
          <Route path="/hospital/departments" element={<HospitalDepartments />} />
          <Route path="/hospital/reception" element={<HospitalReception />} />
          <Route path="/hospital/admissions" element={<HospitalAdmissions />} />
          <Route path="/hospital/beds" element={<HospitalBeds />} />
          <Route path="/hospital/consultations" element={<HospitalConsultations />} />
          <Route path="/hospital/prescriptions" element={<HospitalPrescriptions />} />
          <Route path="/hospital/lab-reports" element={<HospitalLabReports />} />
          <Route path="/hospital/medical-records" element={<HospitalMedicalRecords />} />
          <Route path="/hospital/billing" element={<HospitalBilling />} />
          <Route path="/hospital/payments" element={<HospitalPayments />} />
          <Route path="/hospital/reports" element={<HospitalReports />} />
          <Route path="/hospital/staff" element={<HospitalStaff />} />
          <Route path="/hospital/staff/add" element={<AddStaff />} />
          <Route path="/hospital/staff/:id" element={<StaffDetail />} />
          <Route path="/hospital/activity-logs" element={<HospitalActivityLogs />} />
          <Route path="/hospital/availability" element={<HospitalAvailability />} />
          <Route path="/hospital/settings" element={<HospitalSettings />} />
          <Route path="/hospital/help" element={<HospitalHelp />} />
        </Route>
      </Routes>
    </div>
  );
}
