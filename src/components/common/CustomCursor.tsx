import React, { useEffect, useState } from 'react';

interface CustomCursorProps {
  reducedMotion: boolean;
}

export const CustomCursor: React.FC<CustomCursorProps> = ({ reducedMotion }) => {
  const [enabled, setEnabled] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [label, setLabel] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      setEnabled(false);
      return;
    }
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) {
      setEnabled(false);
      return;
    }
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      const target = (e.target as HTMLElement | null)?.closest('[data-cursor]');
      setLabel(target ? target.getAttribute('data-cursor') : null);
    };
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
    };
  }, [reducedMotion]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[70] hidden -translate-x-1/2 -translate-y-1/2 transition-transform duration-100 ease-out md:block"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%) scale(${pressed ? 0.86 : 1})`,
      }}
    >
      <div
        className={`flex items-center justify-center rounded-full border transition-all duration-200 ${
          label
            ? 'h-14 w-14 border-[#E31837] bg-[#E31837]/15 backdrop-blur-sm'
            : 'h-5 w-5 border-[#E8DFC9]/55 bg-transparent'
        }`}
      >
        {label ? (
          <span className="font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-[#E8DFC9]">
            {label}
          </span>
        ) : (
          <span className="h-1 w-1 rounded-full bg-[#E31837]" />
        )}
      </div>
    </div>
  );
};

