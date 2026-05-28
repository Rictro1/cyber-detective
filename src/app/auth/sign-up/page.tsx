'use client';

import { useState, useRef, FormEvent, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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

// ─── Sign Up Page ──────────────────────────────────────────────────────────────

export default function SignUpPage(): React.ReactElement {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [countdown, setCountdown] = useState(3);

  // Auto-redirect setelah popup muncul
  useEffect(() => {
    if (!showSuccess) return;
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          router.push('/auth/sign-in');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [showSuccess, router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setShowSuccess(false);

    // Validasi password
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Username disimpan di metadata dan dipakai oleh trigger handle_new_user()
          data: {
            username,
          },
          // URL yang akan dikunjungi user setelah klik link verifikasi email
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpError) {
        // Terjemahkan pesan error ke Bahasa Indonesia
        const msg = signUpError.message.toLowerCase();
        if (msg.includes('already registered') || msg.includes('user already registered')) {
          setError('Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.');
        } else if (msg.includes('password should be') || msg.includes('weak password')) {
          setError('Kata sandi minimal 6 karakter.');
        } else if (msg.includes('rate limit') || msg.includes('email rate limit')) {
          setError('Terlalu banyak permintaan. Supabase membatasi pengiriman email — tunggu beberapa menit lalu coba lagi.');
        } else if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
          setError('Format email tidak valid. Periksa kembali alamat emailmu.');
        } else if (msg.includes('signup is disabled')) {
          setError('Pendaftaran akun saat ini dinonaktifkan.');
        } else {
          setError(signUpError.message);
        }
        return;
      }

      // Jika Supabase mengharuskan konfirmasi email
      if (data.user && !data.session) {
        setShowSuccess(true);
        return;
      }

      // Jika konfirmasi email dinonaktifkan (auto-login)
      if (data.session) {
        setShowSuccess(true);
      }
    } catch {
      setError('Terjadi kesalahan tak terduga. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center overflow-x-hidden">

      {/* ── Success Popup Modal ─────────────────────────────────────────────── */}
      {showSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-on-background/40 backdrop-blur-sm" />

          {/* Modal Card */}
          <div
            className="relative z-10 w-full max-w-sm bg-surface-container-lowest border-[4px] border-on-background rounded-2xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-8 text-center"
            style={{ animation: 'popIn 0.3s cubic-bezier(0.34,1.56,0.64,1) both' }}
          >
            {/* Icon */}
            <div className="mb-5 flex justify-center">
              <div className="w-16 h-16 bg-primary border-[4px] border-on-background rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center">
                <span className="material-symbols-outlined text-on-primary text-4xl">
                  check
                </span>
              </div>
            </div>

            {/* Title */}
            <h2 className="font-headline-lg text-headline-lg text-on-background mb-2">
              Akun Berhasil Dibuat!
            </h2>

            {/* Body */}
            <p className="font-body-md text-body-md text-on-surface-variant mb-6">
              Selamat bergabung, Detektif!<br />
              Dialihkan ke halaman masuk dalam...
            </p>

            {/* Countdown Badge */}
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-surface border-[4px] border-on-background rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center">
                <span className="font-headline-lg text-headline-lg text-on-background leading-none">
                  {countdown}
                </span>
              </div>
            </div>

            {/* Manual redirect button */}
            <button
              type="button"
              onClick={() => router.push('/auth/sign-in')}
              className="w-full py-3 px-6 bg-on-background text-surface border-[4px] border-on-background rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,0.25)] font-headline-md text-headline-md flex items-center justify-center gap-2 transition-all hover:opacity-80 active:translate-x-1 active:translate-y-1 active:shadow-none"
            >
              <span>Masuk Sekarang</span>
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
          </div>
        </div>
      )}

      {/* Animation keyframes */}
      <style>{`
        @keyframes popIn {
          from { opacity: 0; transform: scale(0.8) translateY(24px); }
          to   { opacity: 1; transform: scale(1) translateY(0);      }
        }
      `}</style>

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

        {/* Sign Up Form Card */}
        <div className="w-full max-w-[480px] bg-surface-container-lowest border-[4px] border-on-background rounded-2xl neobrutal-shadow p-8 my-10">
          {/* Header */}
          <header className="mb-8">
            <h1 className="font-headline-lg text-headline-lg text-on-background mb-2">
              Buat Akun
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Mulai misi belajarmu hari ini
            </p>
          </header>
          {/* Form */}

            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
              <InputField
                id="username"
                icon="badge"
                label="Nama Agen (Username)"
                placeholder="detective_x"
                type="text"
                value={username}
                onChange={setUsername}
              />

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
                placeholder="Min. 6 karakter"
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
                      <span>Daftar Sekarang</span>
                      <span className="material-symbols-outlined">arrow_forward</span>
                    </>
                  )}
                </button>
              </div>
            </form>


          {/* Footer */}
          <footer className="mt-8 text-center">
            <p className="font-body-md text-body-md text-on-surface">
              Sudah punya akun?{' '}
              <Link
                href="/auth/sign-in"
                className="font-bold text-primary underline decoration-2 underline-offset-4 hover:text-primary-container transition-colors"
              >
                Masuk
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