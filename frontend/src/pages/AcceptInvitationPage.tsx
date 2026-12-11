import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  Building2,
  Mail,
  Lock,
  User,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowRight,
  LogOut,
  Clock,
  Ban,
  Check,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useBackendHealth } from '../hooks/useBackendHealth';
import { BackendStatusBadge } from '../components/BackendStatusBadge';
import {
  acceptInvitation,
  getInvitationDetails,
  registerAndAcceptInvitation,
} from '../services/api';
import { InvitationPublicDetail } from '../types';

export const AcceptInvitationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();

  const { user, logout, switchOrganisation, refreshUser, applyAuthSession } = useAuth();
  const { health, loading: healthLoading, error: healthError, lastChecked, refresh } =
    useBackendHealth();

  const [loading, setLoading] = useState<boolean>(true);
  const [invitation, setInvitation] = useState<InvitationPublicDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Authenticated acceptance state
  const [accepting, setAccepting] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Unauthenticated registration state
  const [fullName, setFullName] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [registering, setRegistering] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    if (!token.trim()) {
      setLoadError('Invalid invitation link: missing invitation token.');
      setLoading(false);
      return;
    }

    async function fetchDetail() {
      setLoading(true);
      setLoadError(null);
      try {
        const detail = await getInvitationDetails(token.trim());
        if (active) {
          setInvitation(detail);
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Unable to load invitation. The link may be expired, revoked, or invalid.',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchDetail();

    return () => {
      active = false;
    };
  }, [token]);

  const handleAuthenticatedAccept = async () => {
    if (!token.trim()) return;
    setAccepting(true);
    setActionError(null);
    try {
      const resp = await acceptInvitation(token.trim());
      setActionSuccess(
        `Successfully joined ${resp.organisation_name} as ${resp.role}. Redirecting to workspace...`,
      );
      await switchOrganisation(resp.organisation_id);
      await refreshUser();
      setTimeout(() => {
        navigate('/', { replace: true });
      }, 1200);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to accept invitation. Please try again.',
      );
    } finally {
      setAccepting(false);
    }
  };

  const handleRegisterAndAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) return;
    setActionError(null);

    if (!fullName.trim()) {
      setActionError('Please enter your full name.');
      return;
    }
    if (password.length < 8) {
      setActionError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setActionError('Passwords do not match.');
      return;
    }

    setRegistering(true);
    try {
      const authResp = await registerAndAcceptInvitation(token.trim(), {
        full_name: fullName.trim(),
        password,
        confirm_password: confirmPassword,
      });
      applyAuthSession(authResp);
      setActionSuccess(
        `Account created! Welcome to ${invitation?.organisation_name || 'the workspace'}. Redirecting...`,
      );
      setTimeout(() => {
        navigate('/', { replace: true });
      }, 1000);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Registration and acceptance failed. Please try again.',
      );
    } finally {
      setRegistering(false);
    }
  };

  const isEmailMatch =
    user && invitation && user.email.trim().toLowerCase() === invitation.email.trim().toLowerCase();

  return (
    <div className="min-h-screen bg-[#212121] text-[#ECECEC] flex flex-col justify-between p-4 sm:p-6 antialiased selection:bg-[#10A37F]/30">
      <header className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#424242]/40">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2F2F2F] border border-[#424242] text-[#10A37F] shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <span className="font-semibold text-lg text-[#ECECEC] tracking-tight">Inkloom AI</span>
            <p className="text-xs text-[#A1A1AA]">Enterprise Brand Compliance Platform</p>
          </div>
        </div>
        <BackendStatusBadge
          health={health}
          loading={healthLoading}
          error={healthError}
          lastChecked={lastChecked}
          onRefresh={refresh}
        />
      </header>

      <main className="flex-1 flex items-center justify-center py-8 sm:py-12 px-0 sm:px-4">
        <div className="w-full max-w-lg space-y-6">
          {/* Loading View */}
          {loading && (
            <div className="rounded-xl border border-[#424242] bg-[#2F2F2F] p-6 sm:p-8 shadow-xl text-center space-y-4">
              <Loader2 className="h-8 w-8 text-[#10A37F] animate-spin mx-auto" />
              <p className="text-sm text-[#A1A1AA]">Verifying secure invitation token...</p>
            </div>
          )}

          {/* Load Error View */}
          {!loading && loadError && (
            <div className="rounded-xl border border-[#EF4444]/30 bg-[#2F2F2F] p-6 sm:p-8 shadow-xl space-y-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#EF4444]">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#ECECEC]">Invalid or Expired Invitation</h3>
                <p className="text-xs text-[#A1A1AA]">{loadError}</p>
              </div>
              <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-lg bg-[#10A37F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0D8F70] transition"
                >
                  Go to Login
                </Link>
                <Link
                  to="/"
                  className="inline-flex items-center justify-center rounded-lg border border-[#424242] bg-[#212121] px-4 py-2.5 text-xs font-semibold text-[#ECECEC] hover:bg-[#424242] transition"
                >
                  Return to Dashboard
                </Link>
              </div>
            </div>
          )}

          {/* Invitation Details / Inactive Statuses */}
          {!loading && invitation && invitation.status !== 'PENDING' && (
            <div className="rounded-xl border border-[#424242] bg-[#2F2F2F] p-6 sm:p-8 shadow-xl space-y-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#212121] border border-[#424242] text-[#ECECEC]">
                {invitation.status === 'ACCEPTED' ? (
                  <Check className="h-6 w-6 text-[#10A37F]" />
                ) : invitation.status === 'REVOKED' ? (
                  <Ban className="h-6 w-6 text-[#EF4444]" />
                ) : (
                  <Clock className="h-6 w-6 text-[#F59E0B]" />
                )}
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#ECECEC]">
                  Invitation {invitation.status === 'ACCEPTED' ? 'Already Accepted' : invitation.status === 'REVOKED' ? 'Revoked' : 'Expired'}
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  This invitation to join <strong className="text-[#ECECEC]">{invitation.organisation_name}</strong> as <span className="font-mono text-[#10A37F]">{invitation.role}</span> is currently marked as <span className="font-mono font-semibold">{invitation.status}</span>.
                </p>
                {invitation.status === 'EXPIRED' && (
                  <p className="text-[11px] text-[#71717A]">
                    Expired on {new Date(invitation.expires_at).toLocaleString()}. Please request an organisation administrator to issue a new invitation.
                  </p>
                )}
              </div>
              <div className="pt-2 flex justify-center gap-3">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-lg bg-[#10A37F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0D8F70] transition"
                >
                  Sign In
                </Link>
              </div>
            </div>
          )}

          {/* Active Pending Invitation Content */}
          {!loading && invitation && invitation.status === 'PENDING' && (
            <div className="rounded-xl border border-[#424242] bg-[#2F2F2F] p-5 sm:p-8 shadow-xl space-y-5 sm:space-y-6">
              {/* Workspace Header */}
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#10A37F]/15 border border-[#10A37F]/30 text-[#10A37F]">
                  <Building2 className="h-6 w-6" />
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[#ECECEC] tracking-tight">
                  Join {invitation.organisation_name}
                </h2>
                <p className="text-xs text-[#A1A1AA]">
                  You have been invited to collaborate as{' '}
                  <span className="rounded bg-[#10A37F]/15 border border-[#10A37F]/30 px-2 py-0.5 font-mono text-[#10A37F] font-semibold">
                    {invitation.role}
                  </span>
                </p>
              </div>

              {/* Status/Error Messages */}
              {actionError && (
                <div className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-xs text-[#EF4444] flex items-center gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}
              {actionSuccess && (
                <div className="rounded-lg border border-[#10A37F]/40 bg-[#10A37F]/10 p-3.5 text-xs text-[#10A37F] flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{actionSuccess}</span>
                </div>
              )}

              {/* State A: User is logged in */}
              {user ? (
                <div className="space-y-5">
                  <div className="rounded-lg border border-[#424242] bg-[#212121] p-4 space-y-1.5 text-xs">
                    <div className="text-[#A1A1AA]">Currently signed in as:</div>
                    <div className="font-semibold text-[#ECECEC] text-sm">{user.full_name}</div>
                    <div className="font-mono text-[#10A37F] break-all">{user.email}</div>
                  </div>

                  {isEmailMatch ? (
                    <div className="space-y-4">
                      <p className="text-xs text-[#A1A1AA] text-center">
                        Your account email matches the invitation recipient ({invitation.email}). Click below to accept and enter the workspace.
                      </p>
                      <button
                        type="button"
                        onClick={handleAuthenticatedAccept}
                        disabled={accepting || !!actionSuccess}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#10A37F] px-4 py-3 min-h-[44px] text-sm font-semibold text-white hover:bg-[#0D8F70] transition disabled:opacity-50"
                      >
                        {accepting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Accepting Invitation...</span>
                          </>
                        ) : (
                          <>
                            <span>Accept Invitation & Enter Workspace</span>
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-xs text-[#F59E0B] space-y-2">
                        <div className="font-semibold flex items-center gap-1.5">
                          <AlertCircle className="h-4 w-4 shrink-0" />
                          <span>Recipient Email Mismatch</span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-[#ECECEC]">
                          This invitation was sent to <strong className="font-mono text-[#ECECEC] break-all">{invitation.email}</strong>, but you are currently signed in as <strong className="font-mono text-[#ECECEC] break-all">{user.email}</strong>.
                        </p>
                        <p className="text-[11px] text-[#A1A1AA]">
                          To maintain strict multi-tenant security, invitations can only be accepted by the intended recipient email.
                        </p>
                      </div>

                      <div className="flex flex-col gap-2.5">
                        <button
                          type="button"
                          onClick={() => void logout()}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#424242] bg-[#212121] px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[#ECECEC] hover:bg-[#424242] transition"
                        >
                          <LogOut className="h-3.5 w-3.5 text-[#A1A1AA]" />
                          <span>Sign Out & Switch Account</span>
                        </button>
                        <Link
                          to="/"
                          className="text-center text-xs text-[#A1A1AA] hover:text-[#ECECEC] transition py-1"
                        >
                          Return to current workspace
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* State B: User is NOT logged in */
                <div className="space-y-5">
                  <div className="rounded-lg border border-[#424242] bg-[#212121] p-4 space-y-1 text-xs">
                    <div className="text-[#A1A1AA]">Invited Recipient:</div>
                    <div className="font-mono text-[#10A37F] font-semibold break-all">{invitation.email}</div>
                  </div>

                  {/* Register & Accept Form */}
                  <form onSubmit={handleRegisterAndAccept} className="space-y-3.5">
                    <div className="text-xs font-semibold text-[#ECECEC]">
                      Create Your Account to Join
                    </div>

                    <div>
                      <label className="block text-xs text-[#A1A1AA] mb-1">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-3.5 sm:top-3 h-4 w-4 text-[#71717A]" />
                        <input
                          type="email"
                          readOnly
                          value={invitation.email}
                          className="w-full rounded-lg border border-[#424242] bg-[#212121] pl-10 pr-3.5 py-2.5 sm:py-2 text-base sm:text-xs text-[#A1A1AA] cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-[#ECECEC] mb-1">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-3.5 sm:top-3 h-4 w-4 text-[#71717A]" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Jane Doe"
                          className="w-full rounded-lg border border-[#424242] bg-[#212121] pl-10 pr-3.5 py-2.5 sm:py-2 text-base sm:text-xs text-[#ECECEC] placeholder-[#71717A] focus:outline-none focus:border-[#10A37F]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#ECECEC] mb-1">Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-3.5 sm:top-3 h-4 w-4 text-[#71717A]" />
                          <input
                            type="password"
                            required
                            minLength={8}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Min 8 chars"
                            className="w-full rounded-lg border border-[#424242] bg-[#212121] pl-10 pr-3.5 py-2.5 sm:py-2 text-base sm:text-xs text-[#ECECEC] placeholder-[#71717A] focus:outline-none focus:border-[#10A37F]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-[#ECECEC] mb-1">Confirm Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-3.5 sm:top-3 h-4 w-4 text-[#71717A]" />
                          <input
                            type="password"
                            required
                            minLength={8}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Repeat password"
                            className="w-full rounded-lg border border-[#424242] bg-[#212121] pl-10 pr-3.5 py-2.5 sm:py-2 text-base sm:text-xs text-[#ECECEC] placeholder-[#71717A] focus:outline-none focus:border-[#10A37F]"
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={registering || !!actionSuccess}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#10A37F] px-4 py-3 min-h-[44px] text-sm font-semibold text-white hover:bg-[#0D8F70] transition disabled:opacity-50"
                    >
                      {registering ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Creating Account & Joining...</span>
                        </>
                      ) : (
                        <>
                          <span>Create Account & Join Workspace</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>

                  <div className="pt-2 border-t border-[#424242] text-center text-xs text-[#A1A1AA]">
                    Already have an Inkloom account with this email?{' '}
                    <Link
                      to={`/login?redirect=${encodeURIComponent(`/accept-invitation?token=${token}`)}`}
                      className="text-[#10A37F] hover:underline font-semibold"
                    >
                      Sign in to accept
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto text-center text-xs text-[#71717A] pt-6 border-t border-[#424242]/40">
        Inkloom AI Enterprise Brand Compliance &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
};
