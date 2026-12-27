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

    // Never autoplay — always paused and driven exclusively by scroll position
    video.pause();
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;

    let rafId = 0;
    let lastTs = performance.now();
    let targetTime = 0;
    let smoothTime = 0;
    let duration = 0;
    let isSeeking = false;
    let lastSeekTime = -1;
    let isInView = true;

    const handleLoadedMetadata = () => {
      duration = Number.isFinite(video.duration) ? video.duration : 0;
      video.pause();
      if (duration > 0) {
        lastSeekTime = 0;
        video.currentTime = 0;
      }
    };

    const handleSeeked = () => {
      isSeeking = false;
    };

    const handleError = () => {
      setVideoFailed(true);
    };

    if (video.readyState >= 1) {
      handleLoadedMetadata();
    } else {
      video.addEventListener('loadedmetadata', handleLoadedMetadata);
    }
    video.addEventListener('seeked', handleSeeked);
    video.addEventListener('error', handleError);

    let stableWidth = window.innerWidth;
    let stableHeight = window.innerHeight;

    const handleResize = () => {
      // Ignore mobile browser address bar vertical resize jitter; only update on width/orientation change
      if (Math.abs(window.innerWidth - stableWidth) > 20) {
        stableWidth = window.innerWidth;
        stableHeight = window.innerHeight;
      }
      updateTargetFromScroll();
    };

    const updateTargetFromScroll = () => {
      if (duration <= 0) return;
      const rect = container.getBoundingClientRect();
      const scrollable = Math.max(1, container.offsetHeight - stableHeight);
      const rawProgress = -rect.top / scrollable;
      targetTime = Math.max(0, Math.min(1, rawProgress)) * duration;
    };

    const tick = (now: number) => {
      if (!isInView) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      updateTargetFromScroll();

      if (duration > 0) {
        // Frame-rate-independent exponential smoothing (feels identical on 60Hz and 120Hz)
        const alpha = 1 - Math.exp(-12 * dt);
        smoothTime += (targetTime - smoothTime) * alpha;

        // Only seek when decoder is idle and frame delta is meaningful (eliminates stutter)
        if (!isSeeking && Math.abs(smoothTime - lastSeekTime) > 0.012) {
          isSeeking = true;
          lastSeekTime = smoothTime;
          video.currentTime = smoothTime;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        isInView = visible;
        if (visible && !rafId) {
          lastTs = performance.now();
          rafId = window.requestAnimationFrame(tick);
        }
      },
      { rootMargin: '100px 0px' }
    );
    observer.observe(container);

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('scroll', updateTargetFromScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateTargetFromScroll);
      window.removeEventListener('resize', handleResize);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('seeked', handleSeeked);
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
      <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden pt-[68px] sm:pt-[76px] lg:pt-0">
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
              className="block h-full w-full select-none bg-[#010f40] object-contain object-center will-change-transform"
              style={{ transform: 'translateZ(0)' }}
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
