'use client';

import { useState, type FormEvent } from 'react';
import { Loader2, Lock, Mail, User, Wind, X } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
}

export function AuthModal({
  open,
  onClose,
  initialMode = 'login',
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg(
        'Supabase authentication is not configured. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.',
      );
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'reset') {
        const redirectTo =
          typeof window !== 'undefined' ? window.location.origin : undefined;
        const { error } = await supabase.auth.resetPasswordForEmail(
          trimmedEmail,
          { redirectTo },
        );
        if (error) {
          setErrorMsg(error.message);
        } else {
          setInfoMsg(
            'Password reset email sent if an account exists for that address.',
          );
        }
        return;
      }

      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }

      if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              display_name: displayName.trim() || trimmedEmail.split('@')[0],
            },
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          onClose();
        } else {
          setInfoMsg(
            'Account created! Please check your inbox and verify your email address before signing in.',
          );
        }
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14251f]/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] rounded-2xl border border-[#e3eae5] bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#205d49] text-white">
              <Wind size={18} />
            </span>
            <div>
              <h2
                id="auth-modal-title"
                className="font-[Manrope,sans-serif] text-[17px] font-bold text-[#1d302e]"
              >
                {mode === 'login'
                  ? 'Sign in to AirAware'
                  : mode === 'register'
                    ? 'Create your AirAware account'
                    : 'Reset your password'}
              </h2>
              <p className="text-[11.5px] text-[#7c8a84]">
                Save locations, preferences, and AQI threshold alerts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#6c7b75] hover:bg-[#f2f6f3]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-display-name"
                className="block text-[11.5px] font-semibold text-[#33463f]"
              >
                Display name
              </label>
              <div className="relative mt-1">
                <User
                  size={14}
                  className="pointer-events-none absolute left-3 top-3 text-[#84918c]"
                />
                <input
                  id="auth-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Jaimini Family"
                  className="w-full rounded-xl border border-[#dce6de] py-2 pl-9 pr-3 text-[13px] text-[#1d302e] outline-none focus:border-[#2e765d]"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-[11.5px] font-semibold text-[#33463f]"
            >
              Email address
            </label>
            <div className="relative mt-1">
              <Mail
                size={14}
                className="pointer-events-none absolute left-3 top-3 text-[#84918c]"
              />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#dce6de] py-2 pl-9 pr-3 text-[13px] text-[#1d302e] outline-none focus:border-[#2e765d]"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <label
                htmlFor="auth-password"
                className="block text-[11.5px] font-semibold text-[#33463f]"
              >
                Password
              </label>
              <div className="relative mt-1">
                <Lock
                  size={14}
                  className="pointer-events-none absolute left-3 top-3 text-[#84918c]"
                />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-[#dce6de] py-2 pl-9 pr-3 text-[13px] text-[#1d302e] outline-none focus:border-[#2e765d]"
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[#efc8c4] bg-[#fdf3f2] p-3 text-[12px] text-[#9e362c]"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl border border-[#cde6d6] bg-[#eef7f1] p-3 text-[12px] text-[#1f5e47]">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#205d49] py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#174636] disabled:opacity-60"
          >
            {loading && <Loader2 size={15} className="animate-spin" />}
            <span>
              {mode === 'login'
                ? 'Sign in'
                : mode === 'register'
                  ? 'Create account'
                  : 'Send reset email'}
            </span>
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf2ee] pt-3 text-[11.5px] text-[#6b7a74]">
          {mode === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="font-semibold text-[#205d49] hover:underline"
              >
                Need an account? Register
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="hover:underline"
              >
                Forgot password?
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className="font-semibold text-[#205d49] hover:underline"
            >
              Back to sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
