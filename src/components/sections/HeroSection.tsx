import React, { useEffect, useRef, useState } from 'react';

interface HeroSectionProps {
  reducedMotion: boolean;
  onJumpToSection: (target: string | number) => void;
}

const HERO_VIDEO_SRC = '/videos/hero-redbull-15s.mp4';
const HERO_POSTER_SRC = '/images/hero-15s-poster.jpg';

export const HeroSection: React.FC<HeroSectionProps> = ({ reducedMotion }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasEndedRef = useRef(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    if (reducedMotion || videoFailed) return;
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;

    const handleEnded = () => {
      hasEndedRef.current = true;
    };

    const handleError = () => {
      setVideoFailed(true);
    };

    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleError);

    // Pause decoding when hero leaves viewport so it never slows down the 3D orbital section
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!hasEndedRef.current && !video.ended && video.paused) {
            video.play().catch(() => {});
          }
        } else if (!video.paused) {
          video.pause();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(section);

    if (!hasEndedRef.current && !video.ended && video.paused) {
      video.play().catch(() => {});
    }

    return () => {
      observer.disconnect();
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('error', handleError);
    };
  }, [reducedMotion, videoFailed]);

  return (
    <section
      id="home"
      ref={sectionRef}
      aria-label="Red Bull Cinematic Hero Animation"
      className="relative w-full overflow-x-clip bg-[#010f40] pt-[68px] sm:pt-[76px] lg:pt-0"
      style={{
        background:
          'radial-gradient(ellipse 85% 95% at 50% 48%, #051b55 0%, #02103e 58%, #000d38 100%)',
      }}
    >
      <div className="relative mx-auto aspect-[16/9] w-full max-w-[calc(100svh*16/9)] bg-[#010f40]">
        {reducedMotion || videoFailed ? (
          <img
            src={HERO_POSTER_SRC}
            alt="Red Bull Energy Drink — Flagship Product"
            width={1920}
            height={1080}
            loading="eager"
            fetchPriority="high"
            decoding="sync"
            draggable={false}
            className="block h-full w-full select-none object-contain object-center"
          />
        ) : (
          <video
            ref={videoRef}
            src={HERO_VIDEO_SRC}
            poster={HERO_POSTER_SRC}
            width={1920}
            height={1080}
            autoPlay
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            disableRemotePlayback
            controlsList="nodownload noplaybackrate noremoteplayback"
            aria-label="Red Bull Energy Drink cinematic 15-second product animation"
            className="block h-full w-full select-none bg-[#010f40] object-contain object-center"
          />
        )}
      </div>

      {/* Seamless navy-to-black transition strip into the 3D orbital section */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-10 w-full sm:h-16 lg:h-20"
        style={{
          background:
            'linear-gradient(to bottom, #020e3e 0%, #010924 46%, #000000 100%)',
        }}
      />
    </section>
  );
};
