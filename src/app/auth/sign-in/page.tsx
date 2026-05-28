'use client';

import { useState, useRef, FormEvent, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

// ─── Input Field with Focus Effect ────────────────────────────────────────────

interface InputFieldProps {
  id: string;
  label: string;
  type: string;
  placeholder: string;
  icon: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}

function InputField({
  id,
  label,
  type,
  placeholder,
  icon,
  value,
  onChange,
  required = true,
}: InputFieldProps): React.ReactElement {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  function handleFocus() {
    if (!wrapperRef.current) return;
    wrapperRef.current.classList.add('neobrutal-shadow-sm');
    wrapperRef.current.style.transform = 'translate(-4px, -4px)';
  }

  function handleBlur() {
    if (!wrapperRef.current) return;
    wrapperRef.current.classList.remove('neobrutal-shadow-sm');
    wrapperRef.current.style.transform = 'translate(0px, 0px)';
  }

  return (
    <div className="space-y-2">
      <label
        className="font-label-bold text-label-bold text-on-background block uppercase"
        htmlFor={id}
      >
        {label}
      </label>
      <div
        ref={wrapperRef}
        className="relative group transition-all duration-150"
        style={{ transform: 'translate(0px, 0px)' }}
      >
        <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">
          {icon}
        </span>
        <input
          className={`w-full pl-12 py-4 bg-surface border-[4px] border-on-background rounded-xl focus:ring-0 focus:border-primary transition-colors font-body-md placeholder:text-outline-variant outline-none ${isPassword ? 'pr-12' : 'pr-4'}`}
          id={id}
          name={id}
          placeholder={placeholder}
          required={required}
          type={inputType}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-background transition-colors"
            onClick={() => setShowPassword((prev) => !prev)}
          >
            <span className="material-symbols-outlined text-[20px]">
              {showPassword ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Sign In Page ──────────────────────────────────────────────────────────────

function SignInForm(): React.ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Tampilkan error jika diredirect dari callback dengan error
  useEffect(() => {
    const callbackError = searchParams.get('error');
    if (callbackError === 'auth_callback_error') {
      setError('Link verifikasi tidak valid atau sudah kadaluarsa. Silakan coba lagi.');
    }
  }, [searchParams]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const supabase = createClient();

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        // Terjemahkan pesan error ke Bahasa Indonesia
        if (
          signInError.message.includes('Invalid login credentials') ||
          signInError.message.includes('invalid_credentials')
        ) {
          setError('Email atau kata sandi salah. Silakan coba lagi.');
        } else if (signInError.message.includes('Email not confirmed')) {
          setError(
            'Email kamu belum dikonfirmasi. Cek inbox email kamu dan klik link verifikasi.'
          );
        } else if (signInError.message.includes('too many requests')) {
          setError('Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.');
        } else {
          setError(signInError.message);
        }
        return;
      }

      // Login berhasil — redirect ke dashboard misi
      router.push('/dashboard/mission');
      router.refresh();
    } catch {
      setError('Terjadi kesalahan tak terduga. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center overflow-x-hidden">
      {/* Background Illustration */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <Image
          src="/auth/auth background.png"
          alt=""
          fill
          style={{ objectFit: 'cover' }}
          priority
        />
      </div>

      {/* Content Canvas */}
      <main className="relative z-10 w-full min-h-screen flex flex-col md:flex-row items-center justify-center md:justify-end px-gutter lg:px-24">
        {/* Left spacer — lets background illustration show */}
        <div className="hidden md:flex flex-1" />

        {/* Sign In Form Card */}
        <div className="w-full max-w-[480px] bg-surface-container-lowest border-[4px] border-on-background rounded-2xl neobrutal-shadow p-8 my-10">
          {/* Header */}
          <header className="mb-8">
            <h1 className="font-headline-lg text-headline-lg text-on-background mb-2">
              Masuk
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Lanjutkan misimu, Detektif
            </p>
          </header>

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            <InputField
              id="email"
              icon="mail"
              label="Alamat Email"
              placeholder="contoh@gmail.com"
              type="email"
              value={email}
              onChange={setEmail}
            />

            <InputField
              id="password"
              icon="lock"
              label="Kata Sandi"
              placeholder="••••••••"
              type="password"
              value={password}
              onChange={setPassword}
            />

            {/* Error Message */}
            {error && (
              <div className="p-4 border-[3px] border-error rounded-xl flex items-start gap-3">
                <span className="material-symbols-outlined text-error mt-0.5 text-base">
                  error
                </span>
                <p className="text-error font-body-md text-body-md text-sm">
                  {error}
                </p>
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-4">
              <button
                className="w-full py-4 px-6 bg-primary text-on-primary border-[4px] border-on-background rounded-xl neobrutal-shadow font-headline-md text-headline-md flex items-center justify-center gap-3 transition-all hover:bg-primary-container active:translate-x-2 active:translate-y-2 active:shadow-none disabled:opacity-60 disabled:cursor-not-allowed"
                type="submit"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="material-symbols-outlined animate-spin">
                      progress_activity
                    </span>
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk</span>
                    <span className="material-symbols-outlined">arrow_forward</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Footer */}
          <footer className="mt-8 text-center">
            <p className="font-body-md text-body-md text-on-surface">
              Belum punya akun?{' '}
              <Link
                href="/auth/sign-up"
                className="font-bold text-primary underline decoration-2 underline-offset-4 hover:text-primary-container transition-colors"
              >
                Daftar
              </Link>
            </p>
          </footer>
        </div>
      </main>

      {/* Atmospheric Accent — bottom left pulse */}
      <div className="fixed bottom-12 left-12 z-20 hidden lg:block animate-pulse">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded-full bg-error border-2 border-on-background shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]" />
        </div>
      </div>
    </div>
  );
}

// ─── Default Export: wrapped with Suspense (required for useSearchParams) ──────

export default function SignInPage(): React.ReactElement {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface-bright-canvas" />}>
      <SignInForm />
    </Suspense>
  );
}
