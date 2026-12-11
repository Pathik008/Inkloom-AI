import React from 'react';
import { Activity, CheckCircle2, AlertTriangle, XCircle, RefreshCw, Database } from 'lucide-react';
import { HealthStatus } from '../types';

interface BackendStatusBadgeProps {
  health: HealthStatus | null;
  loading: boolean;
  error: string | null;
  lastChecked: Date | null;
  onRefresh: () => void;
  compact?: boolean;
}

export const BackendStatusBadge: React.FC<BackendStatusBadgeProps> = ({
  health,
  loading,
  error,
  lastChecked,
  onRefresh,
  compact = false,
}) => {
  const isApiConnected = Boolean(health && health.status === 'healthy' && !error);
  const isDbConnected = Boolean(health?.database_connected);

  if (compact) {
    return (
      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        title={
          lastChecked
            ? `API: ${isApiConnected ? 'Connected' : 'Disconnected'} • Last checked: ${lastChecked.toLocaleTimeString()}`
            : 'Check API health'
        }
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#424242] bg-[#2F2F2F] px-2.5 py-1.5 text-[11px] font-medium text-[#ECECEC] active:bg-[#424242] transition disabled:opacity-50 shrink-0"
      >
        {loading ? (
          <Activity className="h-3.5 w-3.5 animate-pulse text-[#10A37F]" />
        ) : isApiConnected ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-[#10A37F]" />
        ) : (
          <XCircle className="h-3.5 w-3.5 text-[#EF4444]" />
        )}
        <span className={isApiConnected ? 'text-[#10A37F]' : 'text-[#EF4444]'}>
          {loading ? 'Sync' : isApiConnected ? 'Live' : 'Offline'}
        </span>
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 sm:gap-3 rounded-lg border border-[#424242] bg-[#2F2F2F] px-3 py-1.5 sm:px-3.5 text-xs shadow-sm max-w-full">
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        {loading ? (
          <Activity className="h-3.5 w-3.5 animate-pulse text-[#10A37F] shrink-0" />
        ) : isApiConnected ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-[#10A37F] shrink-0" />
        ) : (
          <XCircle className="h-3.5 w-3.5 text-[#EF4444] shrink-0" />
        )}
        <span className="font-medium text-[#ECECEC] truncate">
          API:{' '}
          <span className={isApiConnected ? 'text-[#10A37F]' : 'text-[#EF4444]'}>
            {loading ? 'Checking...' : isApiConnected ? `Connected (v${health?.version})` : 'Disconnected'}
          </span>
        </span>
      </div>

      <span className="hidden sm:inline text-[#424242]">|</span>

      <div className="flex items-center gap-1.5 min-w-0">
        <Database className="h-3.5 w-3.5 text-[#A1A1AA] shrink-0" />
        <span className="text-[#A1A1AA] truncate">
          DB:{' '}
          {isApiConnected ? (
            <span className={isDbConnected ? 'text-[#10A37F] font-medium' : 'text-[#F59E0B] font-medium'}>
              {health?.database_status}
            </span>
          ) : (
            <span className="text-[#71717A]">Unknown</span>
          )}
        </span>
      </div>

      {error && (
        <span className="flex items-center gap-1 text-[#EF4444] min-w-0 max-w-full" title={error}>
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{error}</span>
        </span>
      )}

      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        title={lastChecked ? `Last checked: ${lastChecked.toLocaleTimeString()}` : 'Check health now'}
        className="sm:ml-1 inline-flex items-center gap-1 rounded-md border border-[#424242] bg-[#212121] px-2 py-1 text-[#ECECEC] transition hover:bg-[#424242] disabled:opacity-50 shrink-0"
      >
        <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
        <span>Probe</span>
      </button>
    </div>
  );
};
