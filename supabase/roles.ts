import type { UserRole } from './types';

export const SUPER_ADMIN_ROLE: UserRole = 'super_admin';
export const VERIFIED_ROLE: UserRole = 'verified';
export const STUDENT_ROLE: UserRole = 'student';

export function isSuperAdmin(role: UserRole | null | undefined): boolean {
  return role === 'super_admin';
}

export function isVerified(role: UserRole | null | undefined): boolean {
  return role === 'verified' || role === 'super_admin';
}

/**
 * UI hint for showing event-creation affordances. The real gate is RLS
 * (events_insert_verified_owner requires a verified organization you own).
 */
export function canCreateEvents(role: UserRole | null | undefined): boolean {
  return isVerified(role);
}
