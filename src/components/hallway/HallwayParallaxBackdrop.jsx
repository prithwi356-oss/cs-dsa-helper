import React, { useState, useEffect } from 'react';

export function HallwayParallaxBackdrop({ reducedMotion }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = null;
    const handleMove = (e) => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        const nx = (e.clientX / window.innerWidth - 0.5) * -14;
        const ny = (e.clientY / window.innerHeight - 0.5) * -8;
        setOffset({ x: nx, y: ny });
        rafId = null;
      });
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handleMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        style={{
          transform: reducedMotion
            ? 'none'
            : `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0) scale(1.03)`,
          transition: 'transform 350ms ease-out'
        }}
        className="w-full h-full opacity-[0.42]"
      >
        {/* Distant Hallway Vanishing Walls */}
        <polygon points="0,0 520,270 520,560 0,900" fill="#efe6d5" />
        <polygon points="1440,0 920,270 920,560 1440,900" fill="#efe6d5" />
        {/* End Wall & Window Frame */}
        <rect
          x="520"
          y="270"
          width="400"
          height="290"
          fill="#f6efe2"
          stroke="#d4c7b0"
          strokeWidth="2"
        />
        <rect
          x="635"
          y="315"
          width="170"
          height="135"
          fill="#faf5eb"
          stroke="#cfc2ab"
          strokeWidth="2"
        />

        {/* Distant Left & Right Hallway Locker Banks Receding in Perspective */}
        <polygon
          points="70,130 230,205 230,665 70,790"
          fill="#e6dbc7"
          stroke="#c9bca6"
          strokeWidth="2"
        />
        <polygon
          points="265,220 390,268 390,605 265,650"
          fill="#ebe1cf"
          stroke="#cfc2ab"
          strokeWidth="1.5"
        />
        <polygon
          points="1370,130 1210,205 1210,665 1370,790"
          fill="#e6dbc7"
          stroke="#c9bca6"
          strokeWidth="2"
        />
        <polygon
          points="1175,220 1050,268 1050,605 1175,650"
          fill="#ebe1cf"
          stroke="#cfc2ab"
          strokeWidth="1.5"
        />

        {/* Hallway Floor with Perspective Grid Lines */}
        <polygon points="0,900 520,560 920,560 1440,900" fill="#e5dac6" />
        <line x1="520" y1="560" x2="0" y2="900" stroke="#cbbda6" strokeWidth="2" />
        <line x1="620" y1="560" x2="360" y2="900" stroke="#d3c6b0" strokeWidth="1.5" />
        <line x1="720" y1="560" x2="720" y2="900" stroke="#d3c6b0" strokeWidth="1.5" />
        <line x1="820" y1="560" x2="1080" y2="900" stroke="#d3c6b0" strokeWidth="1.5" />
        <line x1="920" y1="560" x2="1440" y2="900" stroke="#cbbda6" strokeWidth="2" />

        {/* Horizontal Floor Tile Perspective Lines */}
        <line x1="430" y1="618" x2="1010" y2="618" stroke="#d5c8b3" strokeWidth="1.5" />
        <line x1="315" y1="695" x2="1125" y2="695" stroke="#d5c8b3" strokeWidth="1.5" />
        <line x1="165" y1="792" x2="1275" y2="792" stroke="#d5c8b3" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
