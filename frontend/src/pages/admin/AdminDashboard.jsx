import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import AdminHeader from './components/AdminHeader';
import AdminKpiCards from './components/AdminKpiCards';
import AdminAppointmentChart from './components/AdminAppointmentChart';
import AdminVerificationQueue from './components/AdminVerificationQueue';
import AdminAttentionRequired from './components/AdminAttentionRequired';
import AdminPlatformHealth from './components/AdminPlatformHealth';
import AdminActivityFeed from './components/AdminActivityFeed';
import AdminTopProviders from './components/AdminTopProviders';
import AdminReviewModal from './components/AdminReviewModal';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import { getAdminOverview, verifyDoctor, reviewHospitalVerification } from '../../api/adminPg';
import {
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Layers,
  Activity,
  Award,
  Calendar,
  Radio,
} from 'lucide-react';

// Maps the /admin/overview response onto the per-card shape AdminKpiCards
// expects. Only `value` is supplied — the component falls back to sane
// defaults for change/trend/sparkline, since the backend doesn't (yet)
// track historical KPI deltas.
function mapOverviewToKpiData(overview) {
  if (!overview) return null;
  const patients = overview.roleCounts?.patient || 0;
  const doctors = overview.doctors || 0;
  const hospitals = overview.organizations || 0;
  return {
    totalPatients: { value: patients.toLocaleString(), statusText: 'Active registry' },
    activeDoctors: { value: doctors.toLocaleString(), statusText: `${overview.unverifiedDoctors} pending verification` },
    activeHospitals: { value: hospitals.toLocaleString(), statusText: 'Network facilities' },
    todayAppointments: { value: (overview.appointmentsToday || 0).toLocaleString(), statusText: 'Scheduled today' },
    pendingVerifications: { value: (overview.unverifiedDoctors || 0).toLocaleString(), statusText: 'Awaiting review' },
  };
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [selectedRange, setSelectedRange] = useState('today');
  const [overview, setOverview] = useState(null);
  const [kpiData, setKpiData] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);

  const fetchOverview = async () => {
    try {
      setErrorState(null);
      const data = await getAdminOverview();
      setOverview(data);
      setKpiData(mapOverviewToKpiData(data));
    } catch (err) {
      setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  // Review Modal state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedReviewItem, setSelectedReviewItem] = useState(null);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Handle date-range filter switch. KPI totals are current-snapshot only
  // (the backend doesn't track historical deltas yet) — the range still
  // drives the appointment chart below, which remains illustrative.
  const handleRangeChange = (rangeId) => {
    setSelectedRange(rangeId);
    showToast(`Updated telemetry window to ${rangeId === 'today' ? 'Today' : rangeId === '7days' ? 'Last 7 days' : 'Last 30 days'}`);
  };

  // Refresh handler
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchOverview();
      showToast('Live telemetry refreshed across all platform nodes.');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Open Review Modal for an item
  const handleReviewItem = (item) => {
    setSelectedReviewItem(item);
    setReviewModalOpen(true);
  };

  // Quick action from Header — the queue widget now owns its own real
  // data, so there's no "first pending item" to grab from here; just
  // jump to the full queue page.
  const handleReviewApprovalsHeader = () => {
    navigate('/admin/verifications');
  };

  // Forces AdminVerificationQueue to remount (and refetch) after a real
  // approval, via its key prop below.
  const [verificationQueueKey, setVerificationQueueKey] = useState(0);

  // Approval actions — real, matching AdminVerifications.jsx's handling:
  // 'Approve' calls the real verify endpoint for the item's type;
  // Reject/Request-Info have no backend state (verified is a plain
  // boolean, no rejected/pending-info workflow), so they're honest no-ops.
  const handleApproveVerification = async (id, note) => {
    try {
      if (selectedReviewItem?.type === 'Doctor') await verifyDoctor(id);
      else await reviewHospitalVerification(id, true);
      showToast(`Verification for ${selectedReviewItem?.applicantName || id} successfully APPROVED.`);
      setVerificationQueueKey((k) => k + 1);
      fetchOverview();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to approve verification.');
    }
  };

  const handleRejectVerification = (id, note) => {
    showToast('Rejection is not supported — PostgreSQL only tracks a verified/unverified boolean, with no rejected state. No change was made.');
  };

  const handleRequestInfoVerification = (id, note) => {
    showToast('Requesting additional info is not supported — there is no "in review" workflow state in the backend yet.');
  };

  return (
    <AdminLayout activeTitle="Executive Dashboard">
      
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200 border border-slate-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Review Verification Modal */}
      <AdminReviewModal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        item={selectedReviewItem}
        onApprove={handleApproveVerification}
        onReject={handleRejectVerification}
        onRequestInfo={handleRequestInfoVerification}
      />

      <div className="space-y-4 pb-8">
        
        {/* 1. PLATFORM SNAPSHOT: Header & KPI Metrics */}
        <section aria-label="Platform Executive Overview" className="space-y-3">
          <AdminHeader
            greetingName="Admin"
            selectedRange={selectedRange}
            onRangeChange={handleRangeChange}
            onReviewApprovals={handleReviewApprovalsHeader}
            pendingCount={overview?.unverifiedDoctors ?? 0}
            onRefresh={handleRefresh}
            isRefreshing={isRefreshing}
          />

          {/* Loading / Error States */}
          {isLoading ? (
            <AdminLoadingState message="Syncing Zoheaca central metrics..." />
          ) : errorState ? (
            <AdminErrorState message={errorState} onRetry={fetchOverview} />
          ) : (
            <AdminKpiCards
              kpiData={kpiData}
              onCardClick={(route) => navigate(route)}
            />
          )}
        </section>

        {!isLoading && !errorState && (
          <>
            {/* 2. TODAY'S OPERATIONS: Appointment Chart, Attention Required, and Verification Queue */}
            <section aria-label="Today's Operational Workflows" className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <Calendar className="h-4 w-4 text-amber-600" />
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Today's Operations &amp; Action Items
                </h2>
              </div>

              {/* Row: Appointment Overview Chart (1.2fr) & Attention Required (0.8fr) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-7">
                  <AdminAppointmentChart selectedRange={selectedRange} />
                </div>
                <div className="lg:col-span-5">
                  <AdminAttentionRequired />
                </div>
              </div>

              {/* Verification & Credentialing Queue */}
              <div>
                <AdminVerificationQueue key={verificationQueueKey} onReviewItem={handleReviewItem} />
              </div>
            </section>

            {/* 3. PLATFORM HEALTH: Gateway & Infrastructure Health */}
            <section aria-label="Platform Health and Gateway Telemetry" className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <Radio className="h-4 w-4 text-amber-600" />
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Platform Infrastructure &amp; Gateways
                </h2>
              </div>

              <AdminPlatformHealth />
            </section>

            {/* 4. PERFORMANCE & ACTIVITY: Top Providers & Recent Audit Logs */}
            <section aria-label="Provider Performance and Activity Feed" className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <Activity className="h-4 w-4 text-amber-600" />
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Performance &amp; Audit Trail
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-6">
                  <AdminTopProviders />
                </div>
                <div className="lg:col-span-6">
                  <AdminActivityFeed />
                </div>
              </div>
            </section>
          </>
        )}

      </div>
    </AdminLayout>
  );
}
