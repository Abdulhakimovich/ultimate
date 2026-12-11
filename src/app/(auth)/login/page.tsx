'use client';

import { useState, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn, Loader2, Mail, Lock, Eye, EyeOff, AlertCircle, Info } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import { useMounted } from '@/hooks/useMounted';
import Field from '@/components/ui/Field';
import Button from '@/components/ui/Button';
import Checkbox from '@/components/ui/Checkbox';

interface LoginFormData {
  email: string;
  password: string;
}

function sanitizeNextTarget(raw: string | null): string {
  if (!raw) return '/planner';
  if (raw.startsWith('/') && !raw.startsWith('//') && !raw.startsWith('/\\')) {
    return raw;
  }
  return '/planner';
}

function getNextFromWindow(): string {
  if (typeof window === 'undefined') return '/planner';
  return sanitizeNextTarget(new URLSearchParams(window.location.search).get('next'));
}

function CallbackErrorBanner({
  authError,
  callbackErrorMessage,
}: {
  authError: string | null;
  callbackErrorMessage: string;
}) {
  const searchParams = useSearchParams();
  const callbackErrorParam = searchParams.get('error');
  const displayedError =
    authError ||
    (callbackErrorParam === 'auth_callback_failed' ? callbackErrorMessage : null);

  if (!displayedError) return null;

  return (
    <div
      className="p-3.5 border border-[var(--danger)] bg-[var(--danger-soft)] flex items-start gap-2.5 text-xs text-[var(--danger)]"
      role="alert"
    >
      <AlertCircle size={16} className="shrink-0 mt-0.5" />
      <span className="leading-relaxed">{displayedError}</span>
    </div>
  );
}

function RegisterSwitchLink({ prefix, label }: { prefix: string; label: string }) {
  const searchParams = useSearchParams();
  const nextTarget = sanitizeNextTarget(searchParams.get('next'));
  return (
    <>
      <span>{prefix} </span>
      <Link
        href={`/register${nextTarget !== '/planner' ? `?next=${encodeURIComponent(nextTarget)}` : ''}`}
        className="font-display font-bold uppercase tracking-[0.06em] text-[var(--electric-text)] hover:underline ml-1"
      >
        {label}
      </Link>
    </>
  );
}

function LoginForm() {
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const mounted = useMounted();

  const language = useLanguageStore((s) => s.language);
  const displayLang = mounted ? language : 'ru';
  const tr = t(displayLang);

  const loginSchema = useMemo(
    () =>
      z.object({
        email: z.string().email(
          displayLang === 'ru'
            ? 'Некорректный email адрес'
            : displayLang === 'uz'
              ? "Email manzili noto'g'ri"
              : 'Invalid email address',
        ),
        password: z.string().min(1, tr.auth.passwordRequired),
      }),
    [displayLang, tr.auth.passwordRequired],
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setAuthError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (error) {
        setAuthError(error.message || 'Authentication error');
        setIsLoading(false);
      } else {
        router.push(getNextFromWindow());
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected error';
      setAuthError(message);
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const supabase = createClient();
      const nextTarget = getNextFromWindow();
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextTarget)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl,
        },
      });
      if (error) {
        setAuthError(error.message);
        setIsLoading(false);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Google sign-in error';
      setAuthError(message);
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--text)]">
          {tr.auth.loginTitle}
        </h1>
        <p className="text-sm text-[var(--text-2)] mt-1 leading-relaxed">
          {tr.auth.loginSubtitle}
        </p>
      </div>

      {/* Supabase not configured notice */}
      {!isSupabaseConfigured && (
        <div
          className="p-3.5 border border-[var(--line-strong)] bg-[var(--glow-soft)] flex items-start gap-2.5 text-xs text-[var(--text)]"
          role="status"
        >
          <Info size={16} className="shrink-0 mt-0.5 text-[var(--electric-text)]" />
          <span className="leading-relaxed">
            {displayLang === 'ru' &&
              'Синхронизация не настроена: добавьте параметры подключения в .env.local.'}
            {displayLang === 'en' &&
              'Cloud sync is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.'}
            {displayLang === 'uz' &&
              "Bulut sinxronizatsiyasi sozlanmagan. .env.local fayliga ulanish kalitlarini qo'shing."}
          </span>
        </div>
      )}

      {/* Auth / OAuth callback error */}
      <Suspense
        fallback={
          authError ? (
            <div
              className="p-3.5 border border-[var(--danger)] bg-[var(--danger-soft)] flex items-start gap-2.5 text-xs text-[var(--danger)]"
              role="alert"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span className="leading-relaxed">{authError}</span>
            </div>
          ) : null
        }
      >
        <CallbackErrorBanner
          authError={authError}
          callbackErrorMessage={tr.auth.authCallbackError}
        />
      </Suspense>

      {/* Google Ghost Button */}
      <Button
        type="button"
        variant="ghost"
        size="md"
        fullWidth
        disabled={isLoading || !isSupabaseConfigured}
        onClick={handleGoogleLogin}
        leftIcon={
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
        }
      >
        {tr.auth.googleLogin}
      </Button>

      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-[var(--line)]" />
        <span className="font-display text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
          {tr.auth.orContinueWith}
        </span>
        <div className="flex-1 h-px bg-[var(--line)]" />
      </div>

      {/* Email + Password form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <fieldset
          disabled={isLoading || !isSupabaseConfigured}
          className="space-y-4 border-0 p-0 m-0 min-w-0"
        >
          <Field
            {...register('email')}
            type="email"
            label={tr.auth.email}
            placeholder="you@example.com"
            autoComplete="email"
            error={errors.email?.message}
            leftSlot={<Mail size={16} />}
          />

          <Field
            {...register('password')}
            type={showPassword ? 'text' : 'password'}
            label={tr.auth.password}
            placeholder="••••••••"
            autoComplete="current-password"
            error={errors.password?.message}
            leftSlot={<Lock size={16} />}
            rightSlot={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="inline-flex min-w-[40px] min-h-[40px] items-center justify-center text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                aria-label={showPassword ? tr.auth.hidePassword : tr.auth.showPassword}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
          />

          <div className="flex items-center justify-between pt-0.5">
            <div className="inline-flex min-h-[36px] items-center gap-3 select-none text-xs text-[var(--text-2)]">
              <Checkbox
                checked={rememberMe}
                onChange={() => setRememberMe((prev) => !prev)}
                size="sm"
                ariaLabel={tr.auth.rememberMe}
              />
              <span
                onClick={() => setRememberMe((prev) => !prev)}
                className="cursor-pointer"
              >
                {tr.auth.rememberMe}
              </span>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            fullWidth
            loading={isLoading}
            disabled={isLoading || !isSupabaseConfigured}
            leftIcon={
              isLoading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <LogIn size={16} />
              )
            }
          >
            {tr.auth.loginBtn}
          </Button>
        </fieldset>
      </form>

      {/* Switch to Register */}
      <div className="pt-4 border-t border-[var(--line)] text-center text-xs text-[var(--text-2)]">
        <Suspense
          fallback={
            <>
              <span>{tr.auth.noAccount} </span>
              <Link
                href="/register"
                className="font-display font-bold uppercase tracking-[0.06em] text-[var(--electric-text)] hover:underline ml-1"
              >
                {tr.auth.registerBtn}
              </Link>
            </>
          }
        >
          <RegisterSwitchLink prefix={tr.auth.noAccount} label={tr.auth.registerBtn} />
        </Suspense>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <LoginForm />;
}
