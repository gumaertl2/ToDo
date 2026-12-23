// [2026-12-23] - PERFORMANCE & OFFLINE-FIX: Optimistischer Sofort-Start bei lokal gespeicherter Sitzung (isAuthenticated && user), damit schwaches Netz den App-Start nicht mehr bei 'Lade Sitzung...' blockiert.
// src/features/Auth/AuthGuard.tsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useClubStore } from '../../store/useClubStore';

export const AuthGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isAuthLoading, user } = useClubStore();
  const location = useLocation();
  const hasPersistedSession = isAuthenticated && Boolean(user);

  if (isAuthLoading && !hasPersistedSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500 font-medium">Lade Sitzung...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
// --- END OF FILE ---
