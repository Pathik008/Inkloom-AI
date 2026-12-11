import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, Loader2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredPermission,
}) => {
  const { user, loading, activeRole, hasPermission } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#212121] text-[#ECECEC] p-4">
        <div className="flex items-center gap-3 rounded-xl border border-[#424242] bg-[#2F2F2F] px-5 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#10A37F] shrink-0" />
          <span className="text-sm font-medium">Verifying authenticated session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <div className="max-w-2xl mx-auto mt-6 sm:mt-12 rounded-xl border border-[#EF4444]/30 bg-[#2F2F2F] p-5 sm:p-8 text-[#ECECEC] space-y-4">
        <div className="flex items-center gap-3 text-[#EF4444]">
          <ShieldAlert className="h-6 w-6 shrink-0" />
          <h2 className="text-base sm:text-lg font-bold">Insufficient Role Permissions</h2>
        </div>
        <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
          Your active role (<span className="font-mono font-semibold text-[#ECECEC]">{activeRole}</span>)
          does not include the required <code className="text-[#EF4444] break-all">{requiredPermission}</code>{' '}
          permission in the selected organisation workspace.
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
