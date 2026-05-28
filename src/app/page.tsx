'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Dot {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  currentRadius: number;
}

// ─── Dot Background Canvas ───────────────────────────────────────────────────

function DotBackground(): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spacing = 45;
    const dotRadius = 1;
    let dots: Dot[] = [];
    let animFrameId: number;
    const mouse = { x: -1000, y: -1000 };
    let width = 0;
    let height = 0;

    function createDots() {
      dots = [];
      for (let x = 0; x < width + spacing; x += spacing) {
        for (let y = 0; y < height + spacing; y += spacing) {
          dots.push({ baseX: x, baseY: y, x, y, currentRadius: dotRadius });
        }
      }
    }

    function resize() {
      width = canvas!.width = window.innerWidth;
      height = canvas!.height = window.innerHeight;
      createDots();
    }

    function animate() {
      ctx!.clearRect(0, 0, width, height);
      ctx!.fillStyle = '#000000';

      dots.forEach((dot) => {
        const dx = mouse.x - dot.baseX;
        const dy = mouse.y - dot.baseY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const maxDistance = 150;

        let targetX = dot.baseX;
        let targetY = dot.baseY;
        let targetRadius = dotRadius;

        if (distance < maxDistance) {
          const force = (maxDistance - distance) / maxDistance;
          targetX = dot.baseX - dx * force * 0.2;
          targetY = dot.baseY - dy * force * 0.2;
          targetRadius = dotRadius + force * 1.5;
        }

        dot.x += (targetX - dot.x) * 0.1;
        dot.y += (targetY - dot.y) * 0.1;
        dot.currentRadius += (targetRadius - dot.currentRadius) * 0.1;

        ctx!.beginPath();
        ctx!.arc(dot.x, dot.y, dot.currentRadius, 0, Math.PI * 2);
        ctx!.fill();
      });

      animFrameId = requestAnimationFrame(animate);
    }

    function onMouseMove(e: MouseEvent) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }

    resize();
    animate();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return <canvas ref={canvasRef} id="dot-background-canvas" />;
}

// ─── Navbar ──────────────────────────────────────────────────────────────────

function TopNavBar(): React.ReactElement {
  return (
    <header className="top-0 sticky z-50 bg-surface dark:bg-on-background border-on-background dark:border-surface-variant shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,0.1)] flex justify-between items-center px-gutter py-2 max-w-7xl mx-auto rounded-lg mt-4 border-4">
      <div className="flex items-center gap-2">
        <Image
          src="/logo/main logo.png"
          alt="Cyber Detective"
          width={40}
          height={40}
          className="h-10 w-auto object-contain"
          priority
        />
        <span className="font-display text-on-background dark:text-background uppercase italic leading-none text-[22px] md:text-[28px] font-black tracking-tight">
          Cyber Detective
        </span>
      </div>
      <nav className="hidden md:flex gap-8">
        <a
          href="#hero"
          className="font-headline-md text-on-background dark:text-background border-b-4 border-secondary transition-all text-[18px] bg-secondary text-on-secondary px-2 rounded"
        >
          Misi
        </a>
        <a
          href="#features"
          className="font-headline-md text-on-surface-variant dark:text-surface-variant hover:bg-secondary dark:hover:bg-secondary hover:text-on-secondary transition-all px-2 text-[18px]"
        >
          Fitur
        </a>
        <a
          href="#progress"
          className="font-headline-md text-on-surface-variant dark:text-surface-variant hover:bg-secondary dark:hover:bg-secondary hover:text-on-secondary transition-all px-2 text-[18px]"
        >
          Progres
        </a>
        <a
          href="#about"
          className="font-headline-md text-on-surface-variant dark:text-surface-variant hover:bg-secondary dark:hover:bg-secondary hover:text-on-secondary transition-all px-2 text-[18px]"
        >
          Tentang
        </a>
      </nav>
      <Link
        href="/auth/sign-up"
        className="bg-primary text-on-primary border-4 border-on-background neobrutal-shadow font-headline-md transition-all active:translate-x-[4px] active:translate-y-[4px] active:shadow-none hover:bg-secondary py-1.5 px-4 text-body-md rounded-full"
      >
        Mulai Misi
      </Link>
    </header>
  );
}

// ─── Hero Section ────────────────────────────────────────────────────────────

function HeroSection(): React.ReactElement {
  useEffect(() => {
    function onMouseMove(e: MouseEvent) {
      const amount = 20;
      const x = (e.clientX / window.innerWidth - 0.5) * amount;
      const y = (e.clientY / window.innerHeight - 0.5) * amount;

      document
        .querySelectorAll<HTMLElement>('.hero-floating-icon')
        .forEach((icon, index) => {
          const factor = (index + 1) * 0.5;
          icon.style.transform = `translate(${x * factor}px, ${y * factor}px) rotate(${x * 0.2}deg)`;
        });
    }

    window.addEventListener('mousemove', onMouseMove);
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, []);

  return (
    <section id="hero" className="relative min-h-[85vh] flex flex-col items-center justify-center px-gutter pt-20 pb-32 overflow-hidden">
      {/* Copy */}
      <div className="z-10 text-center max-w-5xl space-y-8">
        <h1 className="font-display text-headline-lg-mobile md:text-display uppercase leading-tight">
          Kuasai Seni{' '}
          <span className="bg-tertiary-fixed px-4 inline-block transform -rotate-2">
            Keamanan Siber
          </span>{' '}
          Lewat Aksi Nyata
        </h1>
        <p className="font-body-lg text-body-lg max-w-2xl mx-auto opacity-90">
          Bergabunglah dengan pasukan elite Cyber Detective. Selesaikan misi nyata,
          analisis dengan AI, dan raih pangkatmu di arena belajar gamifikasi
          terbaik.
        </p>
        <div className="flex flex-col sm:flex-row gap-6 justify-center pt-8">
          <button className="bg-primary-container text-on-primary-container border-4 border-on-background px-12 py-6 font-headline-md text-headline-md neobrutal-shadow neobrutal-shadow-hover neobrutal-active rounded-xl">
            Mulai Misimu
          </button>
          <button className="bg-surface-bright text-on-background border-4 border-on-background px-12 py-6 font-headline-md text-headline-md neobrutal-shadow neobrutal-shadow-hover neobrutal-active rounded-xl">
            Jelajahi Fitur
          </button>
        </div>
      </div>

      {/* Floating Icons */}
      <div className="absolute inset-0 pointer-events-none z-0 opacity-40 md:opacity-100">
        <div className="absolute top-[10%] left-[5%] transform rotate-12 scale-150">
          <div className="hero-floating-icon p-4 bg-secondary-container border-4 border-on-background neobrutal-shadow rounded-xl">
            <span className="material-symbols-outlined text-[48px] text-on-secondary-container">
              policy
            </span>
          </div>
        </div>
        <div className="absolute bottom-[15%] left-[10%] transform -rotate-6 scale-125">
          <div className="hero-floating-icon p-4 bg-tertiary-fixed border-4 border-on-background neobrutal-shadow rounded-full">
            <span className="material-symbols-outlined text-[48px] text-on-tertiary-fixed">
              shield
            </span>
          </div>
        </div>
        <div className="absolute top-[20%] right-[10%] transform -rotate-12 scale-150">
          <div className="hero-floating-icon p-6 bg-primary-container border-4 border-on-background neobrutal-shadow rounded-xl">
            <span className="material-symbols-outlined text-[64px] text-on-primary-container">
              lock
            </span>
          </div>
        </div>
        <div className="absolute bottom-[10%] right-[15%] transform rotate-6 scale-110">
          <div className="hero-floating-icon p-4 bg-error-container border-4 border-on-background neobrutal-shadow rounded-xl">
            <span className="material-symbols-outlined text-[48px] text-on-error-container">
              bug_report
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Social Proof Marquee ─────────────────────────────────────────────────────

function SocialProofMarquee(): React.ReactElement {
  return (
    <section className="bg-on-background py-8 border-b-4 border-on-background overflow-hidden whitespace-nowrap">
      <div className="flex animate-marquee gap-12 items-center">
        <span className="text-background font-display text-headline-md uppercase italic">
          Lebih dari 10.000 Agen Aktif di Seluruh Dunia
        </span>
        <span className="text-tertiary-fixed font-headline-md material-symbols-outlined">
          stars
        </span>
        <span className="text-background font-display text-headline-md uppercase italic">
          Bergabung dengan Protokol Elite
        </span>
        <span className="text-tertiary-fixed font-headline-md material-symbols-outlined">
          stars
        </span>
        <span className="text-background font-display text-headline-md uppercase italic">
          Deteksi Ancaman Secara Real-Time
        </span>
        <span className="text-tertiary-fixed font-headline-md material-symbols-outlined">
          stars
        </span>
        <span className="text-background font-display text-headline-md uppercase italic">
          Tingkatkan Kemampuanmu
        </span>
        <span className="text-tertiary-fixed font-headline-md material-symbols-outlined">
          stars
        </span>
        {/* Duplicate for seamless loop */}
        <span className="text-background font-display text-headline-md uppercase italic">
          Lebih dari 10.000 Agen Aktif di Seluruh Dunia
        </span>
        <span className="text-tertiary-fixed font-headline-md material-symbols-outlined">
          stars
        </span>
      </div>
    </section>
  );
}

// ─── Features Section ─────────────────────────────────────────────────────────

function FeaturesSection(): React.ReactElement {
  return (
    <section id="features" className="py-24 px-gutter bg-surface-bright">
      <div className="max-w-7xl mx-auto space-y-16">
        <h2 className="font-display text-headline-lg-mobile md:text-headline-lg text-center">
          Kenapa Bergabung dengan Protokol?
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Feature Card 1 */}
          <div className="bg-surface-container-lowest border-4 border-on-background neobrutal-shadow p-8 rounded-xl space-y-6 flex flex-col items-start neobrutal-shadow-hover transition-all">
            <div className="w-16 h-16 bg-primary-container flex items-center justify-center border-4 border-on-background rounded-xl">
              <span className="material-symbols-outlined text-on-primary-container text-[32px]">
                mystery
              </span>
            </div>
            <h3 className="font-headline-md text-headline-md">Misi Dunia Nyata</h3>
            <p className="font-body-md text-body-md">
              Terjun ke kasus berisiko tinggi seperti &apos;The Shadow Protocol&apos;. Tanpa ceramah
              teori—hanya aksi terminal langsung.
            </p>
            <div className="pt-4 mt-auto">
              <span className="font-label-bold text-label-bold bg-secondary-container text-on-secondary-container px-3 py-1 rounded-full border-2 border-on-background">
                KASUS BARU TIAP MINGGU
              </span>
            </div>
          </div>

          {/* Feature Card 2 */}
          <div className="bg-surface-container-lowest border-4 border-on-background neobrutal-shadow p-8 rounded-xl space-y-6 flex flex-col items-start neobrutal-shadow-hover transition-all">
            <div className="w-16 h-16 bg-tertiary-fixed flex items-center justify-center border-4 border-on-background rounded-xl">
              <span className="material-symbols-outlined text-on-tertiary-fixed text-[32px]">
                psychology
              </span>
            </div>
            <h3 className="font-headline-md text-headline-md">Analisis Berbasis AI</h3>
            <p className="font-body-md text-body-md">
              Mesin neural khusus kami memberikan umpan balik instan atas keputusan
              strategi dan implementasi kode-mu.
            </p>
            <div className="pt-4 mt-auto">
              <span className="font-label-bold text-label-bold bg-primary-container text-on-primary-container px-3 py-1 rounded-full border-2 border-on-background">
                AKURASI 99,9%
              </span>
            </div>
          </div>

          {/* Feature Card 3 */}
          <div className="bg-surface-container-lowest border-4 border-on-background neobrutal-shadow p-8 rounded-xl space-y-6 flex flex-col items-start neobrutal-shadow-hover transition-all">
            <div className="w-16 h-16 bg-secondary-container flex items-center justify-center border-4 border-on-background rounded-xl">
              <span className="material-symbols-outlined text-on-secondary-container text-[32px]">
                military_tech
              </span>
            </div>
            <h3 className="font-headline-md text-headline-md">Progres Gamifikasi</h3>
            <p className="font-body-md text-body-md">
              Kumpulkan XP, naikkan level profil agenmu, dan koleksi badge kriptografi
              langka seiring kamu menguasai kurikulum.
            </p>
            <div className="pt-4 mt-auto">
              <span className="font-label-bold text-label-bold bg-tertiary-fixed text-on-tertiary-fixed px-3 py-1 rounded-full border-2 border-on-background">
                KUMPULKAN SEMUANYA
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Showcase / Dashboard Section ─────────────────────────────────────────────

function ShowcaseSection(): React.ReactElement {
  return (
    <section id="progress" className="py-24 px-gutter bg-surface-container-low border-t-4 border-on-background">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-12 items-center">
        {/* Left — Copy */}
        <div className="flex-1 space-y-8">
          <div className="inline-block bg-secondary-container text-on-secondary-container px-3 py-1 border-2 border-on-background rounded-full font-label-bold text-label-bold uppercase">
            Pusat Misi
          </div>
          <h2 className="font-display text-headline-lg-mobile md:text-headline-lg">
            Pantau Semua Progres Misimu
          </h2>
          <p className="font-body-lg text-body-lg">
            Pantau misi aktif, XP, badge, skor, dan hasil evaluasi AI dalam satu
            dashboard belajar.
          </p>
          <ul className="space-y-4">
            <li className="flex items-center gap-4">
              <span className="material-symbols-outlined text-primary font-bold">target</span>
              <span className="font-headline-md text-body-lg">Pelacakan progres misi</span>
            </li>
            <li className="flex items-center gap-4">
              <span className="material-symbols-outlined text-primary font-bold">psychology</span>
              <span className="font-headline-md text-body-lg">Evaluasi jawaban oleh AI</span>
            </li>
            <li className="flex items-center gap-4">
              <span className="material-symbols-outlined text-primary font-bold">history_edu</span>
              <span className="font-headline-md text-body-lg">Riwayat XP, badge, dan skor</span>
            </li>
          </ul>
          <div className="flex flex-wrap gap-4 pt-4">
            <button className="bg-primary text-on-primary border-4 border-on-background px-8 py-4 font-headline-md neobrutal-shadow neobrutal-shadow-hover neobrutal-active rounded-xl">
              Jelajahi Pusat Misi
            </button>
            <button className="bg-surface-bright text-on-background border-4 border-on-background px-8 py-4 font-headline-md neobrutal-shadow neobrutal-shadow-hover neobrutal-active rounded-xl">
              Lihat Fitur
            </button>
          </div>
        </div>

        {/* Right — Dashboard Preview */}
        <div className="flex-1 w-full">
          <div className="bg-background border-4 border-on-background neobrutal-shadow rounded-xl overflow-hidden p-2 animate-float">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt="Mission Control Dashboard"
              className="w-full h-auto border-4 border-on-background rounded-lg"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBv4jjOtd9_PgNC8nXqslR41-j8u-kjrLR2rdWSFmIOVMJQxiEBH5Vj9JHSXQb0TZo2VFyj2aW6KlQj1RMc30cpdvlI3ALt6wdDM5v7Ai1QSwbodKdrc0Nt4X-kbuz_v0pAagYMEOW7lGbPesjdAlmRqNcNjnjUR5xib2F2qJWkEPEa_T_1X6XpkY8lj4-a6plaWGAOMtxYAcKc2oex1Vd52WaL8ZGm7dEvMOwXWGVJugrXlAntOzJjfusKnbEjGzuTBUwL7XFqKkur"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Badge Marquee Section ────────────────────────────────────────────────────

interface BadgeItem {
  icon: string;
  label: string;
  bg: string;
  textColor: string;
}

const badges: BadgeItem[] = [
  { icon: 'shield', label: 'Pelindung', bg: 'bg-tertiary-fixed', textColor: 'text-on-tertiary-fixed' },
  { icon: 'bolt', label: 'Penyerang', bg: 'bg-secondary-container', textColor: 'text-on-secondary-container' },
  { icon: 'search', label: 'Forensik', bg: 'bg-primary-container', textColor: 'text-on-primary-container' },
  { icon: 'terminal', label: 'Terminal Pro', bg: 'bg-error-container', textColor: 'text-on-error-container' },
  { icon: 'vpn_key', label: 'Kriptologi', bg: 'bg-surface-variant', textColor: 'text-on-surface-variant' },
  { icon: 'stars', label: 'Agen Elite', bg: 'bg-tertiary-fixed', textColor: 'text-on-tertiary-fixed' },
];

function BadgeCard({ icon, label, bg, textColor }: BadgeItem): React.ReactElement {
  return (
    <div className="flex flex-col items-center justify-center bg-background border-4 border-on-background p-4 min-w-[160px] rounded-lg neobrutal-shadow-hover transition-all">
      <div
        className={`w-16 h-16 rounded-full ${bg} border-4 border-on-background flex items-center justify-center mb-3`}
      >
        <span className={`material-symbols-outlined ${textColor} text-[32px]`}>{icon}</span>
      </div>
      <span className="font-label-mono text-label-mono uppercase">{label}</span>
    </div>
  );
}

function BadgeMarqueeSection(): React.ReactElement {
  return (
    <section id="missions" className="py-16 bg-surface-container-low border-y-4 border-on-background overflow-hidden">
      <div className="max-w-7xl mx-auto px-gutter mb-10">
        <h2 className="font-display text-headline-md text-center uppercase tracking-tight">
          Kumpulkan Buktimu
        </h2>
      </div>
      <div className="flex relative w-full">
        <div className="flex animate-marquee-badges gap-6 whitespace-nowrap">
          {/* List 1 */}
          <div className="flex gap-6 items-center">
            {badges.map((b) => (
              <BadgeCard key={`a-${b.label}`} {...b} />
            ))}
          </div>
          {/* Duplicate for seamless loop */}
          <div className="flex gap-6 items-center">
            {badges.map((b) => (
              <BadgeCard key={`b-${b.label}`} {...b} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Final CTA Section ────────────────────────────────────────────────────────

function CTASection(): React.ReactElement {
  return (
    <section className="py-32 px-gutter bg-primary text-on-primary">
      <div className="max-w-4xl mx-auto text-center space-y-12">
        <h2 className="font-display text-headline-lg-mobile md:text-display uppercase">
          Internet Membutuhkanmu, Agen.
        </h2>
        <div className="bg-background text-on-background p-8 border-4 border-on-background neobrutal-shadow rounded-xl">
          <p className="font-headline-md text-headline-md mb-8 italic">
            &ldquo;Cyber Detective bukan sekadar kursus; ini simulasi yang mempersiapkan saya
            menghadapi ancaman nyata lebih baik dari gelar apapun.&rdquo;&nbsp; Agen X
          </p>
          <button className="w-full bg-secondary text-on-secondary border-4 border-on-background py-6 font-display text-headline-md neobrutal-shadow neobrutal-shadow-hover neobrutal-active rounded-xl uppercase tracking-widest">
            Daftar Sekarang
          </button>
        </div>
      </div>
    </section>
  );
}

// ─── Footer ──────────────────────────────────────────────────────────────────

function Footer(): React.ReactElement {
  return (
    <footer id="about" className="w-full mt-auto bg-on-background dark:bg-surface-container-lowest border-t-4 border-on-background relative z-20">
      <div className="flex flex-col md:flex-row justify-between items-center p-container-padding w-full gap-8">
        {/* Brand */}
        <div className="space-y-2 text-center md:text-left">
          <span className="font-headline-lg text-headline-lg text-background dark:text-on-background uppercase italic">
            Cyber Detective HQ
          </span>
          <p className="font-label-bold text-label-bold text-surface-variant dark:text-on-surface-variant">
            © 2026 Cyber Detective HQ. Semua Hak Dilindungi.
          </p>
        </div>

        {/* Nav Links */}
        <nav className="flex gap-8 flex-wrap justify-center">
          {['Kebijakan Privasi', 'Syarat Layanan', 'Dukungan', 'Kontak'].map((label) => (
            <a
              key={label}
              href="#"
              className="font-label-bold text-label-bold text-surface-variant dark:text-on-surface-variant hover:text-tertiary-fixed transition-colors hover:underline"
            >
              {label}
            </a>
          ))}
        </nav>

        {/* Social Icons */}
        <div className="flex gap-4">
          {['share', 'podcasts'].map((icon) => (
            <div
              key={icon}
              className="w-10 h-10 bg-background flex items-center justify-center border-2 border-on-background rounded-lg hover:bg-secondary-fixed transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-on-background">{icon}</span>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}

// ─── Neobrutal Active Effect ──────────────────────────────────────────────────

function useNeobrutalEffect(): void {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('.neobrutal-active');

    function addNoShadow(this: HTMLElement) {
      this.classList.add('no-shadow');
    }
    function removeNoShadow(this: HTMLElement) {
      this.classList.remove('no-shadow');
    }

    els.forEach((el) => {
      el.addEventListener('mousedown', addNoShadow);
      el.addEventListener('mouseup', removeNoShadow);
      el.addEventListener('mouseleave', removeNoShadow);
    });

    return () => {
      els.forEach((el) => {
        el.removeEventListener('mousedown', addNoShadow);
        el.removeEventListener('mouseup', removeNoShadow);
        el.removeEventListener('mouseleave', removeNoShadow);
      });
    };
  }, []);
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage(): React.ReactElement {
  useNeobrutalEffect();

  return (
    <>
      <DotBackground />
      <TopNavBar />
      <main className="relative z-10">
        <HeroSection />
        <SocialProofMarquee />
        <FeaturesSection />
        <ShowcaseSection />
        <BadgeMarqueeSection />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}