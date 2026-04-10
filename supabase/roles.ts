import type { UserRole } from "./types";

export const VENUE_ROLES: readonly UserRole[] = [
  "verified_bar",
  "verified_frat",
  "admin",
] as const;

export function canCreateEvents(role: UserRole | null | undefined): boolean {
  return role != null && VENUE_ROLES.includes(role);
}
