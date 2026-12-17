// [2026-12-17] - FEATURE: Zentrale Hilfsfunktion für reine Spiele-/Arcade-Gäste ('pro-arcade' / arcadeOnly).
// src/core/utils/arcadeAccess.ts
import type { RoleProfile, User } from '../types/models';

export const ARCADE_ONLY_PROFILE_ID = 'pro-arcade';

export const isArcadeOnlyUser = (
  user: Pick<User, 'roleProfileId'> | null | undefined,
  roleProfiles: RoleProfile[] = []
): boolean => {
  if (!user) return false;
  if (user.roleProfileId === ARCADE_ONLY_PROFILE_ID) return true;
  const profile = roleProfiles.find((p) => p.id === user.roleProfileId);
  return Boolean(profile?.permissions?.arcadeOnly);
};
// --- END OF FILE ---
