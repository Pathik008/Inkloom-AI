import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  User as UserIcon,
  Mail,
  Lock,
  Building2,
  AlertCircle,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useBackendHealth } from '../hooks/useBackendHealth';
import { BackendStatusBadge } from '../components/BackendStatusBadge';

export const RegisterPage: React.FC = () => {
  const { user, register } = useAuth();
  const { health, loading: healthLoading, error: healthError, lastChecked, refresh } = useBackendHealth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [organisationName, setOrganisationName] = useState('');
  const [organisationDescription, setOrganisationDescription] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (organisationName.trim().length < 2) {
      setError('Organisation name must be at least 2 characters.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include at least one letter and one number.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirmation password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        confirm_password: confirmPassword,
        organisation_name: organisationName.trim(),
        organisation_description: organisationDescription.trim() || undefined,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed. Please check your inputs.');
    } finally {
      setSubmitting(false);
    }
  };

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

      <main className="w-full max-w-lg mx-auto my-6 sm:my-8">
        <div className="rounded-xl border border-[#424242] bg-[#2F2F2F] p-5 sm:p-8 shadow-xl space-y-5 sm:space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold text-[#ECECEC] tracking-tight">
              Create Account & Organisation Workspace
            </h1>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              Registers your account and provisions your initial organisation with <code className="text-[#10A37F]">ADMIN</code> role in a single atomic transaction.
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-xs text-[#EF4444] flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-fullname" className="block text-xs font-medium text-[#ECECEC] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="h-4 w-4 text-[#71717A] absolute left-3.5 top-3.5 sm:top-3" />
                  <input
                    id="reg-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-lg border border-[#424242] bg-[#212121] pl-10 pr-4 py-2.5 sm:py-2 text-base sm:text-sm text-[#ECECEC] placeholder-[#71717A] focus:border-[#10A37F] focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-[#ECECEC] mb-1.5">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[#71717A] absolute left-3.5 top-3.5 sm:top-3" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aarav@company.com"
                    className="w-full rounded-lg border border-[#424242] bg-[#212121] pl-10 pr-4 py-2.5 sm:py-2 text-base sm:text-sm text-[#ECECEC] placeholder-[#71717A] focus:border-[#10A37F] focus:outline-none transition"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="reg-org" className="block text-xs font-medium text-[#ECECEC] mb-1.5">
                Initial Organisation / Brand Workspace Name
              </label>
              <div className="relative">
                <Building2 className="h-4 w-4 text-[#71717A] absolute left-3.5 top-3.5 sm:top-3" />
                <input
                  id="reg-org"
                  type="text"
                  required
                  value={organisationName}
                  onChange={(e) => setOrganisationName(e.target.value)}
                  placeholder="Acme Consumer Brands"
                  className="w-full rounded-lg border border-[#424242] bg-[#212121] pl-10 pr-4 py-2.5 sm:py-2 text-base sm:text-sm text-[#ECECEC] placeholder-[#71717A] focus:border-[#10A37F] focus:outline-none transition"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-org-desc" className="block text-xs font-medium text-[#ECECEC] mb-1.5">
                Workspace Description <span className="text-[#71717A]">(Optional)</span>
              </label>
              <input
                id="reg-org-desc"
                type="text"
                value={organisationDescription}
                onChange={(e) => setOrganisationDescription(e.target.value)}
                placeholder="Global marketing compliance workspace"
                className="w-full rounded-lg border border-[#424242] bg-[#212121] px-4 py-2.5 sm:py-2 text-base sm:text-sm text-[#ECECEC] placeholder-[#71717A] focus:border-[#10A37F] focus:outline-none transition"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-password" className="block text-xs font-medium text-[#ECECEC] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#71717A] absolute left-3.5 top-3.5 sm:top-3" />
                  <input
                    id="reg-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars, letter + number"
                    className="w-full rounded-lg border border-[#424242] bg-[#212121] pl-10 pr-4 py-2.5 sm:py-2 text-base sm:text-sm text-[#ECECEC] placeholder-[#71717A] focus:border-[#10A37F] focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#ECECEC] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#71717A] absolute left-3.5 top-3.5 sm:top-3" />
                  <input
                    id="reg-confirm"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-lg border border-[#424242] bg-[#212121] pl-10 pr-4 py-2.5 sm:py-2 text-base sm:text-sm text-[#ECECEC] placeholder-[#71717A] focus:border-[#10A37F] focus:outline-none transition"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#10A37F] hover:bg-[#0D8F70] px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white shadow-sm transition disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating Workspace...</span>
                </>
              ) : (
                <>
                  <span>Create Account & Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-[#424242] text-center text-xs text-[#A1A1AA]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#10A37F] hover:underline">
              Sign in here
            </Link>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-[#71717A] pt-4 border-t border-[#424242]/40">
        Argon2id Password Hashing • Signed JWT Access Control • Multi-Tenant RBAC Isolation
      </footer>
    </div>
  );
};
