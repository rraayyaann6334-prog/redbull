import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Flag,
  Trophy,
} from 'lucide-react';
import { F1_CALENDAR, F1_DRIVERS, F1_TECH_SYSTEMS } from '../../data/racing';
import { playSoftClick } from '../../utils/soundFx';

interface RacingPageProps {
  onBackHome: () => void;
}

export const RacingPage: React.FC<RacingPageProps> = ({ onBackHome }) => {
  const heroSectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlayingWithSound, setIsPlayingWithSound] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [activeTechId, setActiveTechId] = useState(F1_TECH_SYSTEMS[0].id);

  const activeTech = F1_TECH_SYSTEMS.find((t) => t.id === activeTechId) || F1_TECH_SYSTEMS[0];

  // Auto-play WITH SOUND when entering viewport; pause & silence immediately when leaving
  useEffect(() => {
    const stopVideoAndAudio = () => {
      const video = videoRef.current;
      if (video) {
        video.pause();
        video.muted = true;
      }
      setIsPlayingWithSound(false);
    };

    const tryPlayWithSound = () => {
      const video = videoRef.current;
      if (!video) return;
      video.muted = false;
      video.volume = 1;
      video
        .play()
        .then(() => {
          setIsPlayingWithSound(true);
          setAutoplayBlocked(false);
        })
        .catch(() => {
          // Do NOT silently fall back to muted playback; inform user that browser interaction is required
          video.pause();
          setIsPlayingWithSound(false);
          setAutoplayBlocked(true);
        });
    };

    const section = heroSectionRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
          tryPlayWithSound();
        } else {
          stopVideoAndAudio();
        }
      },
      { threshold: [0, 0.25] }
    );

    if (section) observer.observe(section);

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopVideoAndAudio();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stopVideoAndAudio();
    };
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#02040a] text-[#E8DFC9]">
      {/* 1. FULL-WIDTH CINEMATIC F1 VIDEO HERO (with original audio + sound toggle) */}
      <section
        ref={heroSectionRef}
        className="relative flex min-h-[78svh] w-full flex-col justify-between overflow-hidden bg-black px-4 pb-8 pt-24 sm:min-h-screen sm:px-10 sm:pb-12 sm:pt-28"
      >
        <video
          ref={videoRef}
          src="/videos/f1-hero-4k.mp4"
          poster="/images/racing/f1-hero-poster.jpg"
          loop
          playsInline
          preload="auto"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          style={{
            filter: 'brightness(1.04) contrast(1.08) saturate(1.1)',
          }}
        />

        {/* Lighter Cinematic Contrast Overlay (keeps Red Bull F1 car bright & crisp) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(2,4,10,0.46) 0%, rgba(2,4,10,0.12) 45%, rgba(2,4,10,0.62) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 58% 68% at 14% 62%, rgba(2,4,10,0.58) 0%, transparent 68%)',
          }}
        />

        {/* Top Bar inside F1 Hero */}
        <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              playSoftClick();
              onBackHome();
            }}
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/50 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#E8DFC9] backdrop-blur-md transition hover:border-[#E31837] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            BACK TO RED BULL
          </button>

          {autoplayBlocked && (
            <div className="rounded-full border border-[#E31837]/60 bg-black/75 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#E8DFC9] backdrop-blur-md">
              BROWSER INTERACTION REQUIRED FOR AUDIO PLAYBACK
            </div>
          )}
        </div>

        {/* Minimal Editorial Text Overlay */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto my-auto w-full max-w-7xl pt-12"
        >
          <div className="max-w-2xl">
            <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#E31837]">
              F1 RACING
            </span>
            <h1 className="mt-3 font-display text-4xl uppercase leading-[0.9] tracking-tight text-white sm:text-7xl lg:text-8xl">
              ENGINEERED TO
              <span className="block text-[#E31837]">DEFY LIMITS.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-[#E8DFC9]/90 sm:text-lg">
              Experience the speed, precision and technology of Formula 1.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#f1-team"
                onClick={() => playSoftClick()}
                className="inline-flex items-center gap-2 rounded-full bg-[#E31837] px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-[0_12px_32px_rgba(227,24,55,0.45)] transition hover:bg-[#ff2244]"
              >
                EXPLORE F1
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </motion.div>

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/65 sm:flex-row sm:items-center sm:tracking-[0.22em]">
          <span>ORACLE RED BULL RACING</span>
          <span>
            {isPlayingWithSound
              ? 'ORIGINAL AUDIO PLAYING'
              : autoplayBlocked
                ? 'INTERACTION REQUIRED BY BROWSER'
                : 'PAUSED OUTSIDE VIEWPORT'}
          </span>
        </div>
      </section>

      {/* 2. DRIVER PROFILES */}
      <section id="f1-team" className="border-t border-white/10 bg-[#020612] px-6 py-20 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#FACC15]">
            TEAM LINEUP
          </span>
          <h2 className="mt-2 font-display text-4xl uppercase text-white sm:text-5xl">
            DRIVER <span className="text-[#E31837]">PROFILES</span>
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {F1_DRIVERS.map((driver) => (
              <article
                key={driver.id}
                className="group relative overflow-hidden rounded-2xl border border-white/12 bg-gradient-to-br from-[#07112b] to-[#04070f]"
              >
                <div className="relative h-80 w-full overflow-hidden bg-black sm:h-96">
                  <img
                    src={driver.photo}
                    alt={`${driver.name} — Oracle Red Bull Racing`}
                    className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${
                      driver.id === 'liam-lawson' ? 'object-[50%_18%]' : 'object-top'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07112b] via-[#07112b]/20 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 right-5 font-display text-7xl leading-none text-white/15"
                  >
                    {driver.number}
                  </div>
                </div>
                <div className="relative z-10 p-7">
                  <div className="flex items-center gap-3">
                    <span
                      className="rounded-full px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white"
                      style={{ backgroundColor: driver.accent }}
                    >
                      #{driver.number}
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8C8C8]">
                      {driver.nationality}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-4xl uppercase text-white">{driver.name}</h3>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[#60A5FA]">
                    {driver.role}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-[#C8C8C8]/90">{driver.bio}</p>

                  <div className="mt-6 grid grid-cols-2 gap-3 border-y border-white/10 py-4 sm:grid-cols-4">
                    {driver.stats.map((st) => (
                      <div key={st.label}>
                        <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#C8C8C8]/65">
                          {st.label}
                        </div>
                        <div className="mt-1 font-mono text-xs font-semibold text-white">
                          {st.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  <ul className="mt-5 space-y-2 text-sm text-[#E8DFC9]/90">
                    {driver.achievements.map((ach) => (
                      <li key={ach} className="flex items-start gap-2.5">
                        <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-[#FACC15]" />
                        <span>{ach}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. RACING TECHNOLOGY */}
      <section className="border-t border-white/10 bg-[#030712] px-6 py-20 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#60A5FA]">
            ENGINEERING SYSTEMS
          </span>
          <h2 className="mt-2 font-display text-4xl uppercase text-white sm:text-5xl">
            RACING <span className="text-[#E31837]">TECHNOLOGY</span>
          </h2>

          <div className="mt-8 flex flex-wrap gap-2">
            {F1_TECH_SYSTEMS.map((sys) => (
              <button
                key={sys.id}
                type="button"
                onClick={() => {
                  playSoftClick();
                  setActiveTechId(sys.id);
                }}
                className={`rounded-full px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] transition ${
                  sys.id === activeTech.id
                    ? 'bg-[#E31837] text-white'
                    : 'border border-white/15 bg-black/40 text-[#C8C8C8] hover:border-white/45 hover:text-white'
                }`}
              >
                {sys.title}
              </button>
            ))}
          </div>

          <div className="mt-8 grid gap-6 rounded-2xl border border-white/12 bg-gradient-to-br from-[#07112b]/80 to-[#050810] p-7 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FACC15]">
                {activeTech.subtitle}
              </span>
              <h3 className="mt-2 font-display text-3xl uppercase text-white sm:text-4xl">
                {activeTech.title}
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-[#C8C8C8] sm:text-base">
                {activeTech.description}
              </p>
            </div>
            <div className="grid gap-3 lg:col-span-5">
              {activeTech.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="rounded-xl border border-white/10 bg-black/40 px-4 py-3"
                >
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8C8C8]/65">
                    {spec.label}
                  </div>
                  <div className="mt-1 font-mono text-sm font-semibold text-white">
                    {spec.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. RACE CALENDAR */}
      <section className="border-t border-white/10 bg-[#020612] px-6 py-20 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#FACC15]">
                GLOBAL CHAMPIONSHIP
              </span>
              <h2 className="mt-2 font-display text-4xl uppercase text-white sm:text-5xl">
                RACE <span className="text-[#E31837]">CALENDAR</span>
              </h2>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C8C8C8]/70">
              KEY SEASON HIGHLIGHTS
            </span>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {F1_CALENDAR.map((race) => (
              <div
                key={race.round}
                className="rounded-xl border border-white/10 bg-[#070e22]/80 p-5 transition hover:border-[#064DFF]/60"
              >
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                  <span className="text-[#60A5FA]">ROUND {String(race.round).padStart(2, '0')}</span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/40 px-2.5 py-0.5 text-[#E8DFC9]">
                    <Flag className="h-3 w-3 text-[#E31837]" />
                    {race.status}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-2xl uppercase text-white">{race.name}</h3>
                <p className="mt-1 text-xs text-[#C8C8C8]">{race.circuit}</p>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#E8DFC9]/80">
                  <span>{race.country}</span>
                  <span>{race.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
