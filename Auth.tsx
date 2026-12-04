import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import FormField from '@/components/FormField';
import { useApp } from '@/context/app-context';
import { passwordStrength } from '@/lib/password';

export default function Auth() {
  const { user, signIn, signUp, pushToast } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    navigate('/dashboard', { replace: true });
  }

  const strength = passwordStrength(password);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setErrors({});
    setConfirmPassword('');
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (mode === 'login') {
      if (password.length === 0) next.password = 'Enter your password.';
    } else {
      if (!strength.isValid) {
        next.password = 'Password must be at least 8 characters.';
      }
      if (confirmPassword !== password) {
        next.confirmPassword = 'Passwords do not match.';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate() || submitting) return;
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(email.trim(), password);
        if (error) {
          setErrors({ form: error });
          return;
        }
        pushToast({ kind: 'success', message: 'Signed in. Welcome back!' });
        navigate('/dashboard');
      } else {
        const { error, needsSignIn } = await signUp(email.trim(), password);
        if (error) {
          setErrors({ form: error });
          return;
        }
        if (needsSignIn) {
          pushToast({
            kind: 'success',
            message: 'Account created. Please sign in to continue.',
          });
          switchMode('login');
        } else {
          pushToast({ kind: 'success', message: 'Account created. Welcome to CryptoShield!' });
          navigate('/dashboard');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-cyan-500/5 backdrop-blur sm:p-8">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/30">
            <ShieldCheck className="h-7 w-7 text-white" />
          </span>
          <h1 className="text-2xl font-bold text-white">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {mode === 'login'
              ? 'Sign in to sync your encryption activity across sessions.'
              : 'Sign up to back up your activity log to the cloud.'}
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-slate-950/60 p-1">
          {(['login', 'register'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => switchMode(tab)}
              aria-pressed={mode === tab}
              className={`rounded-lg py-2 text-sm font-medium transition-colors ${
                mode === tab
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab === 'login' ? 'Sign in' : 'Register'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {errors.form && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200"
            >
              {errors.form}
            </div>
          )}

          <FormField
            label="Email"
            id="email"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="you@example.com"
            autoComplete="email"
            error={errors.email}
          />

          <div className="relative">
            <FormField
              label="Password"
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={setPassword}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              error={errors.password}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-9 text-slate-400 transition-colors hover:text-slate-200"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {mode === 'register' && password.length > 0 && (
            <div>
              <div className="flex gap-1" aria-hidden>
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      i < strength.score
                        ? strength.score >= 3
                          ? 'bg-emerald-500'
                          : strength.score === 2
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-400">Strength: {strength.label}</p>
            </div>
          )}

          {mode === 'register' && (
            <FormField
              label="Confirm password"
              id="confirm-password"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Repeat your password"
              autoComplete="new-password"
              error={errors.confirmPassword}
            />
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting
              ? mode === 'login'
                ? 'Signing in…'
                : 'Creating account…'
              : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Encryption happens entirely in your browser. Your passwords and keys are never sent to
          our servers.
        </p>
      </div>
    </div>
  );
}
