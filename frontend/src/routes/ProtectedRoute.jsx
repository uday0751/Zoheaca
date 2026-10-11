import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';

// The dedicated-port checks that used to live here (5174/5175/5176 =
// doctor/hospital/admin) granted <Outlet/> with NO session check at all —
// visiting the port directly bypassed authentication entirely at the
// route level. It never exposed real backend data (every API call still
// goes through apiClient's Authorization header, which the real backend
// rejects with 401 for an absent/invalid session), but it did let an
// unauthenticated visitor render the full portal shell. Fixed as part of
// the production cutover's RBAC hardening — every portal, dedicated port
// or not, now requires the same real session check.
export default function ProtectedRoute({ allowedRoles, redirectTo }) {
  const { user, token } = useSelector((state) => state.auth);

  if (!token || !user) {
    const fallback = redirectTo || (allowedRoles?.length === 1 ? `/${allowedRoles[0]}/login` : '/login');
    return <Navigate to={fallback} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  return <Outlet />;
}
