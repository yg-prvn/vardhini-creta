import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, Lock, User, Moon, Sun, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { isApiConfigured } from '../../services/api/apiClient';
import { BrandLogo } from '../../components/common/UIComponents';
import { APP_TAGLINE, ROLES } from '../../constants';

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your username, email, or mobile number'),
  password: z.string().min(1, 'Enter your password'),
  rememberMe: z.boolean().optional(),
});

export function LoginPage() {
  const { login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '', rememberMe: true },
  });

  const apiConfigured = isApiConfigured();

  const onSubmit = async (values) => {
    setApiError('');
    try {
      const loggedUser = await login(values.identifier, values.password, values.rememberMe);
      toast.success(`Welcome back, ${loggedUser.name}!`);
      const redirectFrom = location.state?.from?.pathname;
      if (redirectFrom && redirectFrom !== '/login') {
        navigate(redirectFrom, { replace: true });
      } else if (loggedUser.role === ROLES.ADMIN || loggedUser.role === ROLES.MANAGER) {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/search', { replace: true });
      }
    } catch (err) {
      setApiError(err.message || 'Unable to sign in. Please verify your credentials.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-sand-50 via-brand-50/40 to-amber-50/30 dark:from-[#141210] dark:via-[#191512] dark:to-[#141210] px-4 py-8">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-1.5 rounded-full border bg-white/80 px-3 py-1.5 text-xs font-semibold text-sand-700 backdrop-blur hover:bg-white dark:bg-[#1d1a17] dark:text-stone-300"
          aria-label="Toggle color theme"
        >
          {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
          {isDark ? 'Light' : 'Dark'}
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className="text-center mb-7">
            <div className="inline-flex justify-center mb-3">
              <BrandLogo size="lg" />
            </div>
            <p className="text-sm font-medium text-sand-700/80 dark:text-stone-400">
              {APP_TAGLINE}
            </p>
          </div>

          <div className="rounded-3xl border bg-white/95 p-6 sm:p-8 shadow-xl shadow-sand-900/5 backdrop-blur dark:bg-[#1d1a17]">
            <h1 className="text-xl font-extrabold text-sand-900 dark:text-white mb-1">
              Sign in to your account
            </h1>
            <p className="text-xs text-sand-700/75 dark:text-stone-400 mb-6">
              Use your username, email address, or registered mobile number.
            </p>

            {!apiConfigured && (
              <div className="mb-5 flex gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <strong className="font-bold block">Backend URL Not Configured</strong>
                  Set <code className="font-mono bg-amber-100/80 dark:bg-amber-900/40 px-1 rounded">VITE_API_BASE_URL</code> in your{' '}
                  <code className="font-mono">.env</code> file to your deployed Google Apps Script Web App URL.
                </div>
              </div>
            )}

            {apiError && (
              <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{apiError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label htmlFor="identifier" className="block text-xs font-bold mb-1.5">
                  Username / Email / Mobile
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sand-700/50 dark:text-stone-500" />
                  <input
                    id="identifier"
                    type="text"
                    autoComplete="username"
                    placeholder="e.g. admin or 9876543210"
                    {...register('identifier')}
                    className="w-full rounded-xl border bg-sand-50/60 pl-10 pr-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15 dark:bg-[#141210] dark:focus:bg-[#141210]"
                  />
                </div>
                {errors.identifier && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.identifier.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-bold mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sand-700/50 dark:text-stone-500" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    {...register('password')}
                    className="w-full rounded-xl border bg-sand-50/60 pl-10 pr-11 py-3 text-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15 dark:bg-[#141210] dark:focus:bg-[#141210]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-sand-700/60 hover:text-sand-900 dark:text-stone-400 dark:hover:text-white"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.password.message}</p>
                )}
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-sand-700 dark:text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register('rememberMe')}
                    className="h-4 w-4 rounded border-sand-300 accent-brand-500"
                  />
                  Remember me on this device
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-brand-400 px-4 py-3 text-sm font-bold text-white shadow-md shadow-brand-500/20 hover:from-brand-600 hover:to-brand-500 disabled:opacity-70 transition"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-[11px] text-sand-700/65 dark:text-stone-500">
            Securely powered by Google Apps Script & Google Sheets • © {new Date().getFullYear()} Vardhini Creta
          </p>
        </div>
      </div>
    </div>
  );
}
