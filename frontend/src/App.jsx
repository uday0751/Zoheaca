import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import SmoothScroll from './components/layout/SmoothScroll';
import Navbar from './components/Navbar';
import ProtectedRoute from './routes/ProtectedRoute';
import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/patient/Dashboard';
import FindDoctors from './pages/patient/FindDoctors';
import MyAppointments from './pages/patient/MyAppointments';
import PatientComingSoon from './pages/patient/PatientComingSoon';
import MedicalRecords from './pages/patient/MedicalRecords';
import PatientDoctorProfile from './pages/patient/DoctorProfile';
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
import HospitalDashboard from './pages/hospital/HospitalDashboard';
import HospitalAppointments from './pages/hospital/HospitalAppointments';
import HospitalDoctors from './pages/hospital/HospitalDoctors';
import AddDoctor from './pages/hospital/AddDoctor';
import DoctorDetail from './pages/hospital/DoctorDetail';
import HospitalStaff from './pages/hospital/HospitalStaff';
import HospitalActivityLogs from './pages/hospital/HospitalActivityLogs';
import AddStaff from './pages/hospital/AddStaff';
import StaffDetail from './pages/hospital/StaffDetail';
import HospitalLayout from './pages/hospital/HospitalLayout';
import ComingSoon from './components/ComingSoon';
import NotificationsPage from './pages/NotificationsPage';

export default function App() {
  const location = useLocation();
  const showNavbar = location.pathname === '/';
  const isDarkPage = location.pathname === '/login' || location.pathname === '/register';

  return (
    <SmoothScroll>
    <div className={showNavbar ? 'min-h-screen bg-slate-50' : isDarkPage ? 'min-h-screen bg-background' : 'min-h-screen'}>
      {showNavbar && <Navbar />}
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* TEMPORARILY UNPROTECTED FOR PREVIEW */}
          <Route path="/patient" element={<FindDoctors />} />
          <Route path="/patient/doctors/:id" element={<PatientDoctorProfile />} />

          <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
            <Route path="/patient/dashboard" element={<Dashboard />} />
            <Route path="/patient/appointments" element={<MyAppointments />} />
            <Route
              path="/patient/lab-tests"
              element={
                <PatientComingSoon
                  title="Lab Tests are coming soon"
                  description="Book and track lab tests right from your dashboard soon."
                  icon="biotech"
                />
              }
            />
            <Route path="/patient/medical-records" element={<MedicalRecords />} />
            <Route
              path="/patient/ai-health-tools"
              element={
                <PatientComingSoon
                  title="AI Health Tools are coming soon"
                  description="Symptom checks and personalized health insights are on the way."
                  icon="psychology"
                />
              }
            />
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
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/hospitals" element={<AdminHospitals />} />
            <Route path="/admin/security" element={<AdminSecurity />} />
            <Route path="/admin/analytics" element={<AdminAnalytics />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['hospital', 'staff']} />}>
            <Route path="/hospital" element={<HospitalDashboard />} />
            <Route path="/hospital/appointments" element={<HospitalAppointments />} />
            <Route path="/hospital/doctors" element={<HospitalDoctors />} />
            <Route path="/hospital/doctors/add" element={<AddDoctor />} />
            <Route path="/hospital/doctors/:id" element={<DoctorDetail />} />
            <Route path="/hospital/staff" element={<HospitalStaff />} />
            <Route path="/hospital/staff/add" element={<AddStaff />} />
            <Route path="/hospital/staff/:id" element={<StaffDetail />} />
            <Route path="/hospital/activity-logs" element={<HospitalActivityLogs />} />
            <Route
              path="/hospital/settings"
              element={
                <HospitalLayout>
                  <ComingSoon title="Settings are coming soon" icon="settings" />
                </HospitalLayout>
              }
            />
          </Route>
        </Routes>
      </AnimatePresence>
    </div>
    </SmoothScroll>
  );
}
