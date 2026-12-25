import React, { useEffect, useRef, useState } from 'react';

interface HeroSectionProps {
  reducedMotion: boolean;
  onJumpToSection: (target: string | number) => void;
}

const HERO_VIDEO_SRC = '/videos/hero-redbull-15s.mp4';
const HERO_POSTER_SRC = '/images/hero-15s-poster.jpg';

export const HeroSection: React.FC<HeroSectionProps> = ({ reducedMotion }) => {
  const containerRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    if (reducedMotion || videoFailed) return;
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video) return;

    // Never autoplay — always keep video paused and driven strictly by scroll position
    video.pause();
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;

    let rafId = 0;
    let targetTime = 0;
    let smoothTime = 0;
    let duration = 0;

    const handleLoadedMetadata = () => {
      duration = Number.isFinite(video.duration) ? video.duration : 0;
      video.pause();
      if (duration > 0) {
        video.currentTime = 0;
      }
    };

    const handleError = () => {
      setVideoFailed(true);
    };

    if (video.readyState >= 1) {
      handleLoadedMetadata();
    } else {
      video.addEventListener('loadedmetadata', handleLoadedMetadata);
    }
    video.addEventListener('error', handleError);

    const updateTargetFromScroll = () => {
      if (duration <= 0) return;
      const rect = container.getBoundingClientRect();
      const scrollable = Math.max(1, container.offsetHeight - window.innerHeight);
      const rawProgress = -rect.top / scrollable;
      const clamped = Math.max(0, Math.min(1, rawProgress));
      targetTime = clamped * duration;
    };

    const tick = () => {
      updateTargetFromScroll();
      if (duration > 0) {
        smoothTime += (targetTime - smoothTime) * 0.14;
        if (Math.abs(video.currentTime - smoothTime) > 0.015) {
          video.currentTime = smoothTime;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('scroll', updateTargetFromScroll, { passive: true });
    window.addEventListener('resize', updateTargetFromScroll, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateTargetFromScroll);
      window.removeEventListener('resize', updateTargetFromScroll);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('error', handleError);
    };
  }, [reducedMotion, videoFailed]);

  return (
    <section
      id="home"
      ref={containerRef}
      aria-label="Red Bull Scroll-Controlled Hero Animation"
      className="relative h-[450vh] w-full bg-[#010f40]"
      style={{
        background:
          'radial-gradient(ellipse 85% 95% at 50% 48%, #051b55 0%, #02103e 58%, #000d38 100%)',
      }}
    >
      <div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden pt-[68px] sm:pt-[76px] lg:pt-0">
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
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              disableRemotePlayback
              controlsList="nodownload noplaybackrate noremoteplayback"
              aria-label="Red Bull Energy Drink scroll-controlled 15-second product animation"
              className="block h-full w-full select-none bg-[#010f40] object-contain object-center"
            />
          )}
        </div>
      </div>

      {/* Seamless navy-to-black transition strip at the bottom of the scroll track */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-14 sm:h-20"
        style={{
          background:
            'linear-gradient(to bottom, rgba(2,14,62,0) 0%, #010924 52%, #000000 100%)',
        }}
      />
    </section>
  );
};
