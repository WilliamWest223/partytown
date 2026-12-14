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
 * UI gate for event creation: verified accounts and super admins.
 * The database still enforces the real rule (events_insert_verified_owner:
 * the user must own a verified organization), so this only hides the UI.
 */
export function canCreateEvents(role: UserRole | null | undefined): boolean {
  return isVerified(role);
}
