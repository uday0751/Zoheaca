import { UserRole } from '../types';

export function isAdminEnabled(): boolean {
  // Defaults to true in dev; can be explicitly disabled via EXPO_PUBLIC_ENABLE_ADMIN=false
  return process.env.EXPO_PUBLIC_ENABLE_ADMIN !== 'false';
}

export function getHomeRouteForRole(role?: UserRole | string | null): string {
  switch (role) {
    case 'doctor':
      return '/(doctor)';
    case 'hospital':
    case 'staff':
      return '/(hospital)';
    case 'admin':
      return isAdminEnabled() ? '/(admin)' : '/(patient)';
    case 'patient':
    default:
      return '/(patient)';
  }
}

export function isRoleAllowedInPortal(
  userRole: UserRole | string | undefined | null,
  portal: 'patient' | 'doctor' | 'hospital' | 'admin'
): boolean {
  if (!userRole) return false;
  if (portal === 'patient') return userRole === 'patient';
  if (portal === 'doctor') return userRole === 'doctor';
  if (portal === 'hospital') return userRole === 'hospital' || userRole === 'staff';
  if (portal === 'admin') return userRole === 'admin' && isAdminEnabled();
  return false;
}
