import React, { useState, useRef } from 'react';
import { ArrowRight } from 'lucide-react';

export function LockerDoorCard({
  section,
  number,
  isEnabled,
  isOpening,
  onSelect,
  reducedMotion
}) {
  const IconComponent = section.icon;
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 0, sy: 10 });
  const [isTapped, setIsTapped] = useState(false);
  const cardRef = useRef(null);

  const handleMouseMove = (e) => {
    if (!isEnabled || reducedMotion || isOpening) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const normY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const ry = normX * 8;
    const rx = -normY * 8;
    setTilt({
      rx,
      ry,
      sx: -normX * 12,
      sy: 14 - normY * 8
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, sx: 0, sy: 10 });
  };

  const handlePointerDown = () => {
    if (!isEnabled) return;
    setIsTapped(true);
  };

  const handlePointerUp = () => {
    setIsTapped(false);
  };

  const doorTransform = isOpening && !reducedMotion
    ? 'rotateY(-102deg)'
    : isTapped && !reducedMotion
    ? 'scale(0.985) rotateY(-4deg)'
    : !reducedMotion
    ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
    : 'none';

  const dynamicShadow = isEnabled
    ? `${tilt.sx.toFixed(1)}px ${tilt.sy.toFixed(1)}px 22px rgba(38, 34, 32, 0.16), 0 2px 0 #cfc2ac`
    : '0 4px 12px rgba(38, 34, 32, 0.06)';

  return (
    <div
      ref={cardRef}
      style={{ perspective: '1200px' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative h-[228px] select-none"
    >
      {/* Recessed Dark Locker Interior Revealed as the Door Swings Open */}
      <div className="absolute inset-0 rounded-xl bg-[#262220] border-2 border-[#3b3531] p-5 flex flex-col justify-between shadow-inner overflow-hidden">
        <div className="flex items-center justify-between text-xs font-mono text-[#d9ceba]">
          <span>LOCKER #{String(number).padStart(2, '0')}</span>
          <span className="text-[#d94e3f] font-semibold">OPENING...</span>
        </div>
        <div className="my-auto border-y border-[#3b3531] py-3">
          <div className="font-fraunces text-lg font-bold text-[#faf5eb]">
            {section.title}
          </div>
          <div className="text-xs text-[#cfc3ae] mt-1">
            Entering workspace...
          </div>
        </div>
        <div className="h-2 rounded-full bg-[#3b3531] w-2/3" />
      </div>

      {/* Hinged Metal Locker Door */}
      <button
        type="button"
        disabled={!isEnabled || isOpening}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={() => {
          if (isEnabled && !isOpening) onSelect(section);
        }}
        style={{
          transformStyle: 'preserve-3d',
          transformOrigin: 'left center',
          transform: doorTransform,
          boxShadow: dynamicShadow,
          transition: isOpening
            ? 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1), opacity 350ms ease'
            : 'transform 180ms ease-out, box-shadow 180ms ease-out'
        }}
        className={`relative w-full h-full rounded-xl border-2 p-5 text-left flex flex-col justify-between backface-hidden ${
          isEnabled
            ? 'bg-gradient-to-b from-[#f5ede0] to-[#eae0cd] border-[#c4b7a1] hover:border-[#d94e3f] cursor-pointer'
            : 'bg-[#f2eadb]/75 border-[#dcd0bc] opacity-65 cursor-not-allowed'
        }`}
      >
        <div className="pointer-events-none absolute inset-2 rounded-lg border border-[#262220]/10" />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-sm bg-[#262220] text-[#faf5eb] shadow-2xs tracking-wider">
              #{String(number).padStart(2, '0')}
            </span>

            <div className="flex flex-col gap-1 w-12" aria-hidden="true">
              <span className="h-[3px] w-full rounded-full bg-[#b5a892] shadow-[inset_0_1px_0_rgba(38,34,32,0.35)]" />
              <span className="h-[3px] w-full rounded-full bg-[#b5a892] shadow-[inset_0_1px_0_rgba(38,34,32,0.35)]" />
              <span className="h-[3px] w-full rounded-full bg-[#b5a892] shadow-[inset_0_1px_0_rgba(38,34,32,0.35)]" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isEnabled && (
              <span className="text-[11px] font-semibold text-[#5a5148] bg-[#e3d8c4] px-2 py-0.5 rounded-sm border border-[#c9bca6]">
                Coming soon
              </span>
            )}
            <div
              className={`w-9 h-9 rounded-md border flex items-center justify-center ${
                isEnabled
                  ? 'bg-[#faf5eb] border-[#c9bca6] text-[#d94e3f]'
                  : 'bg-[#faf5eb]/60 border-[#d6cbb7] text-[#7a7066]'
              }`}
            >
              <IconComponent className="w-4 h-4" />
            </div>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
        >
          <div className="w-2.5 h-12 rounded-sm bg-[#4a433d] border border-[#262220] shadow-xs flex flex-col items-center justify-between py-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#d6cbb7]" />
            <span className="w-1 h-4 rounded-xs bg-[#262220]" />
          </div>
        </div>

        <div className="relative z-10 pr-5 mt-auto">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-fraunces text-lg font-bold text-[#262220] leading-snug">
              {section.title}
            </h3>
            {isEnabled && (
              <ArrowRight className="w-4 h-4 text-[#d94e3f] shrink-0" />
            )}
          </div>
          <p className="text-xs sm:text-[13px] text-[#474039] mt-1 leading-relaxed line-clamp-2">
            {section.subtitle}
          </p>
        </div>
      </button>
    </div>
  );
}
