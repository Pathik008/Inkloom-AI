import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  BookOpen,
  FileUp,
  FileCheck2,
  FileEdit,
  CheckSquare,
  BarChart3,
  ScrollText,
  Settings,
  LogOut,
  Building2,
  ChevronRight,
  Menu,
  X,
} from 'lucide-react';
import { BackendStatusBadge } from '../components/BackendStatusBadge';
import { useBackendHealth } from '../hooks/useBackendHealth';
import { useAuth } from '../hooks/useAuth';

const NAV_ITEMS = [
  { to: '/', label: 'Overview & Telemetry', shortLabel: 'Home', icon: LayoutDashboard, phase: 'Phase 1', requiredPermission: undefined },
  { to: '/settings', label: 'Org & RBAC Settings', shortLabel: 'Settings', icon: Settings, phase: 'Phase 2', requiredPermission: 'users:read' },
  { to: '/brand-hub', label: 'Brand Hub & Kits', shortLabel: 'Brand Hub', icon: BookOpen, phase: 'Phase 3', requiredPermission: 'brand:read' },
  { to: '/content-upload', label: 'Content Ingestion', shortLabel: 'Upload', icon: FileUp, phase: 'Phase 4', requiredPermission: 'content:create' },
  { to: '/compliance-review', label: 'Compliance Review', shortLabel: 'Review', icon: FileCheck2, phase: 'Phase 5-7', requiredPermission: 'content:review' },
  { to: '/content-editor', label: 'Content Editor', shortLabel: 'Editor', icon: FileEdit, phase: 'Phase 7', requiredPermission: 'content:edit' },
  { to: '/approvals', label: 'Approval Inbox', shortLabel: 'Approvals', icon: CheckSquare, phase: 'Phase 8', requiredPermission: 'content:review' },
  { to: '/audit-logs', label: 'Audit Trail', shortLabel: 'Audit', icon: ScrollText, phase: 'Phase 8', requiredPermission: 'audit:read' },
  { to: '/analytics', label: 'Analytics & Reports', shortLabel: 'Analytics', icon: BarChart3, phase: 'Phase 9', requiredPermission: 'content:review' },
];

const BOTTOM_NAV_PATHS = ['/', '/brand-hub', '/compliance-review', '/approvals'];

export const AppLayout: React.FC = () => {
  const { health, loading, error, lastChecked, refresh } = useBackendHealth();
  const {
    user,
    activeOrganisationId,
    activeRole,
    hasPermission,
    switchOrganisation,
    logout,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile drawer automatically on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Close mobile drawer on Escape key & lock background scroll when open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.requiredPermission || hasPermission(item.requiredPermission),
  );

  const bottomNavItems = visibleNavItems.filter((item) => BOTTOM_NAV_PATHS.includes(item.to));

  const currentNav = NAV_ITEMS.find((item) =>
    item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to),
  );

  const renderSidebarContent = (isMobileDrawer: boolean) => (
    <>
      <div className="flex flex-col min-h-0 flex-1">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-3 px-4 lg:px-5 py-4 border-b border-[#424242]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2F2F2F] border border-[#424242] text-[#10A37F] shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold tracking-tight text-[#ECECEC] text-sm">Inkloom AI</span>
                <span className="rounded bg-[#10A37F]/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#10A37F] border border-[#10A37F]/30">
                  Round 3
                </span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] truncate">Brand Governance</p>
            </div>
          </div>
          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-[#424242] bg-[#212121] text-[#A1A1AA] hover:text-[#ECECEC] active:bg-[#2F2F2F] transition shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Active Organisation Switcher */}
        {user && user.memberships.length > 0 && (
          <div className="px-3.5 py-3 border-b border-[#424242] space-y-1.5">
            <label
              htmlFor={isMobileDrawer ? 'mobile-org-switcher' : 'org-switcher'}
              className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-[#A1A1AA]"
            >
              <span className="flex items-center gap-1.5 text-[#A1A1AA]">
                <Building2 className="h-3 w-3 text-[#10A37F]" />
                <span>Workspace</span>
              </span>
              <span className="text-[9px] font-mono text-[#71717A]">Tenant</span>
            </label>
            <select
              id={isMobileDrawer ? 'mobile-org-switcher' : 'org-switcher'}
              value={activeOrganisationId ?? ''}
              onChange={(e) => {
                void switchOrganisation(e.target.value);
                if (isMobileDrawer) setMobileMenuOpen(false);
              }}
              className="w-full rounded-lg border border-[#424242] bg-[#212121] px-2.5 py-2 lg:py-1.5 text-sm lg:text-xs text-[#ECECEC] focus:border-[#10A37F] focus:outline-none transition cursor-pointer"
            >
              {user.memberships.map((m) => (
                <option key={m.organisation.id} value={m.organisation.id}>
                  {m.organisation.name} • {m.role}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="p-2 space-y-1 lg:space-y-0.5 overflow-y-auto flex-1" aria-label="Main navigation">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => {
                  if (isMobileDrawer) setMobileMenuOpen(false);
                }}
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-lg px-3 ${
                    isMobileDrawer ? 'py-3 min-h-[44px] text-sm' : 'py-2 text-xs'
                  } font-medium transition-colors ${
                    isActive
                      ? 'bg-[#2F2F2F] text-[#ECECEC] font-semibold border border-[#10A37F]/30'
                      : 'text-[#A1A1AA] hover:bg-[#2F2F2F]/60 hover:text-[#ECECEC] border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`h-4 w-4 shrink-0 transition ${isActive ? 'text-[#10A37F]' : ''}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="text-[9px] rounded px-1.5 py-0.5 bg-[#212121] text-[#71717A] border border-[#424242] font-mono shrink-0">
                      {item.phase}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* User Profile & Logout Footer */}
      <div className={`p-3 border-t border-[#424242] bg-[#171717] space-y-2 ${isMobileDrawer ? 'pb-safe' : ''}`}>
        {user && (
          <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#212121] border border-[#424242]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-md bg-[#10A37F]/20 text-[#10A37F] border border-[#10A37F]/30 flex items-center justify-center font-bold text-xs shrink-0">
                {user.full_name?.charAt(0) || 'U'}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#ECECEC] truncate">{user.full_name}</div>
                <div className="text-[10px] text-[#A1A1AA] truncate">{user.email}</div>
              </div>
            </div>
            <span className="rounded bg-[#2F2F2F] border border-[#424242] px-1.5 py-0.5 text-[9px] font-mono text-[#A1A1AA] shrink-0">
              {activeRole}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleLogout()}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#424242] bg-[#212121] hover:bg-[#424242] px-3 ${
            isMobileDrawer ? 'py-2.5 min-h-[44px] text-sm' : 'py-1.5 text-xs'
          } font-medium text-[#A1A1AA] hover:text-[#ECECEC] transition`}
        >
          <LogOut className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#212121] text-[#ECECEC] antialiased selection:bg-[#10A37F]/30">
      {/* Desktop Sidebar - Hidden on Mobile/Tablet (< lg), Fixed Width on Desktop */}
      <aside className="hidden lg:flex lg:w-64 lg:sticky lg:top-0 lg:h-screen border-r border-[#424242] bg-[#171717] flex-col justify-between shrink-0 z-20">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Out Navigation Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          {/* Drawer Panel */}
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[#171717] border-r border-[#424242] flex flex-col justify-between shadow-2xl pt-safe">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="w-full flex-1 flex flex-col min-w-0 bg-[#212121]">
        {/* Mobile Compact Top App Bar (< lg) */}
        <header className="lg:hidden sticky top-0 z-30 border-b border-[#424242] bg-[#171717]/95 backdrop-blur px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 pt-safe">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-[#424242] bg-[#212121] text-[#ECECEC] active:bg-[#2F2F2F] transition shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2F2F2F] border border-[#424242] text-[#10A37F] shrink-0">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#ECECEC] truncate leading-tight">
                  Inkloom AI
                </div>
                <div className="text-[11px] text-[#A1A1AA] truncate leading-tight">
                  {currentNav?.label || 'Overview'}
                </div>
              </div>
            </div>
          </div>

          <BackendStatusBadge
            health={health}
            loading={loading}
            error={error}
            lastChecked={lastChecked}
            onRefresh={refresh}
            compact
          />
        </header>

        {/* Desktop Header (lg+) */}
        <header className="hidden lg:flex border-b border-[#424242] bg-[#212121] px-8 py-3.5 flex-wrap items-center justify-between gap-4 sticky top-0 z-10">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
              <span>Workspace</span>
              <ChevronRight className="h-3 w-3 text-[#71717A]" />
              <span className="font-medium text-[#ECECEC]">{currentNav?.label || 'Overview'}</span>
            </div>
            <h1 className="text-sm font-semibold text-[#ECECEC] tracking-tight">
              Enterprise Brand Compliance & Review Workspace
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <BackendStatusBadge
              health={health}
              loading={loading}
              error={error}
              lastChecked={lastChecked}
              onRefresh={refresh}
            />
          </div>
        </header>

        <main className="w-full flex-1 px-3.5 py-4 pb-24 sm:px-6 sm:py-6 sm:pb-24 lg:p-8 lg:pb-8 overflow-y-auto bg-[#212121] min-w-0">
          <Outlet context={{ health, loading, error, lastChecked, refresh }} />
        </main>

        {/* Mobile Bottom Navigation Bar (< lg) */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#424242] bg-[#171717]/95 backdrop-blur pb-safe"
        >
          <div className="flex items-stretch justify-around px-1">
            {bottomNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex-1 flex flex-col items-center justify-center gap-0.5 py-2 px-1 min-h-[56px] text-[10px] font-medium transition-colors ${
                      isActive ? 'text-[#10A37F]' : 'text-[#A1A1AA] active:text-[#ECECEC]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`h-5 w-5 ${isActive ? 'text-[#10A37F]' : 'text-[#A1A1AA]'}`} />
                      <span className="truncate max-w-full">{item.shortLabel}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 py-2 px-1 min-h-[56px] text-[10px] font-medium text-[#A1A1AA] active:text-[#ECECEC] transition-colors"
            >
              <Menu className="h-5 w-5" />
              <span>More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};

export default AppLayout;
