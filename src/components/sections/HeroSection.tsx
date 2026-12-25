import React from 'react';

interface HeroSectionProps {
  reducedMotion: boolean;
  onJumpToSection: (target: string | number) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = () => {
  return (
    <section
      id="home"
      aria-label="Red Bull Hero"
      className="relative w-full overflow-x-clip bg-[#010f40] pt-[68px] sm:pt-[76px] lg:pt-0"
      style={{
        background:
          'radial-gradient(ellipse 85% 95% at 50% 48%, #051b55 0%, #02103e 58%, #000d38 100%)',
      }}
    >
      <div className="relative mx-auto aspect-[16/9] w-full max-w-[calc(100svh*16/9)] bg-[#010f40]">
        <img
          src="/images/hero-home.jpg"
          alt="Red Bull Energy Drink — Flagship Product"
          loading="eager"
          fetchPriority="high"
          decoding="sync"
          draggable={false}
          className="block h-full w-full select-none object-contain object-center"
        />
      </div>

      {/* Seamless navy-to-black transition strip below the image */}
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
