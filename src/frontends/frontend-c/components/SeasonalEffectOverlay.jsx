import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';

const COUNT_BY_INTENSITY = {
  low: 18,
  medium: 32,
  high: 50,
};

const DURATION_RANGE_BY_SPEED = {
  slow: [14, 23],
  normal: [9, 16],
  fast: [5.5, 10],
};

function pseudoRandom(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const HOLI_PALETTE = ['#ec4899', '#f59e0b', '#8b5cf6', '#10b981', '#06b6d4'];
const PATRIOT_PALETTE = ['#FF9933', '#CBD5E1', '#138808'];
const KITE_PALETTE = ['#0284c7', '#f59e0b', '#ec4899', '#10b981', '#8b5cf6'];
const CONFETTI_PALETTE = ['#2c2c54', '#d4af37', '#ec4899', '#10b981', '#f59e0b'];
const BUILT_IN_SHAPES = new Set([
  'snow',
  'diwali',
  'dhanteras',
  'navratri',
  'ganesh',
  'holi',
  'eid',
  'christmas',
  'newyear',
  'hearts',
  'petals',
  'rakhi',
  'sankranti',
  'patriot',
  'sparkles',
  'stars',
  'confetti',
]);

function renderShape(type, size, color, isDot, customSymbol, customImageUrl, index = 0) {
  if (type === 'custom') {
    if (customImageUrl) {
      return (
        <img
          src={customImageUrl}
          alt=""
          aria-hidden="true"
          style={{ width: size + 4, height: size + 4 }}
          className="object-contain select-none"
        />
      );
    }
    return (
      <span
        style={{ fontSize: `${size + 2}px`, color, lineHeight: 1 }}
        className="select-none drop-shadow-[0_1px_2px_rgba(36,27,82,0.18)]"
      >
        {customSymbol || '❄'}
      </span>
    );
  }

  if (isDot) {
    return (
      <span
        style={{
          width: Math.max(3, Math.round(size * 0.42)),
          height: Math.max(3, Math.round(size * 0.42)),
          backgroundColor: color,
        }}
        className="block rounded-full shadow-[0_0_6px_rgba(255,255,255,0.65)]"
      />
    );
  }

  const commonSvgProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    'aria-hidden': true,
    style: { filter: 'drop-shadow(0 1px 2px rgba(36, 27, 82, 0.16))' },
  };

  if (type === 'diwali') {
    if (index % 3 === 0) {
      return (
        <svg {...commonSvgProps}>
          <path
            d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z"
            fill="#fbbf24"
            fillOpacity="0.9"
          />
        </svg>
      );
    }
    return (
      <svg {...commonSvgProps}>
        <path
          d="M12 3.5C13.9 6.1 14.4 8.2 12 9.8C9.6 8.2 10.1 6.1 12 3.5Z"
          fill="#fbbf24"
        />
        <path
          d="M4 13C4.8 17.2 8.2 19.5 12 19.5C15.8 19.5 19.2 17.2 20 13H4Z"
          fill={color}
          fillOpacity="0.88"
        />
      </svg>
    );
  }

  if (type === 'dhanteras') {
    return (
      <svg {...commonSvgProps}>
        <circle cx="12" cy="12" r="8.5" fill={color} fillOpacity="0.85" stroke="#fef08a" strokeWidth="1.2" />
        <path d="M12 7.5L15 12L12 16.5L9 12L12 7.5Z" fill="#fef9c3" fillOpacity="0.9" />
      </svg>
    );
  }

  if (type === 'navratri') {
    return (
      <svg {...commonSvgProps}>
        <circle cx="12" cy="6" r="2.6" fill={color} fillOpacity="0.85" />
        <circle cx="18" cy="12" r="2.6" fill={color} fillOpacity="0.85" />
        <circle cx="12" cy="18" r="2.6" fill={color} fillOpacity="0.85" />
        <circle cx="6" cy="12" r="2.6" fill={color} fillOpacity="0.85" />
        <circle cx="7.8" cy="7.8" r="2.2" fill="#facc15" fillOpacity="0.85" />
        <circle cx="16.2" cy="7.8" r="2.2" fill="#facc15" fillOpacity="0.85" />
        <circle cx="16.2" cy="16.2" r="2.2" fill="#facc15" fillOpacity="0.85" />
        <circle cx="7.8" cy="16.2" r="2.2" fill="#facc15" fillOpacity="0.85" />
        <circle cx="12" cy="12" r="2.8" fill="#fef08a" />
      </svg>
    );
  }

  if (type === 'ganesh') {
    return (
      <svg {...commonSvgProps}>
        <path d="M12 3.5C14.5 7 14.8 11.5 12 15C9.2 11.5 9.5 7 12 3.5Z" fill={color} fillOpacity="0.88" />
        <path d="M12 15C15.5 13 18.8 10 19.5 6.8C16.5 7.5 14 10 12 15Z" fill={color} fillOpacity="0.72" />
        <path d="M12 15C8.5 13 5.2 10 4.5 6.8C7.5 7.5 10 10 12 15Z" fill={color} fillOpacity="0.72" />
        <path d="M7 16.5C9.5 18.5 14.5 18.5 17 16.5C15 15 9 15 7 16.5Z" fill="#fbbf24" fillOpacity="0.85" />
      </svg>
    );
  }

  if (type === 'holi') {
    const holiColor = index % 6 === 0 ? color : HOLI_PALETTE[index % HOLI_PALETTE.length];
    return (
      <svg {...commonSvgProps}>
        <circle cx="12" cy="12" r="6" fill={holiColor} fillOpacity="0.78" />
        <circle cx="6.5" cy="7.5" r="2.2" fill={holiColor} fillOpacity="0.65" />
        <circle cx="17.5" cy="16.5" r="2" fill={holiColor} fillOpacity="0.65" />
        <circle cx="17" cy="7" r="1.5" fill={holiColor} fillOpacity="0.55" />
      </svg>
    );
  }

  if (type === 'eid') {
    if (index % 3 === 0) {
      return (
        <svg {...commonSvgProps}>
          <path
            d="M12 2.5L14.2 9.4L21.5 12L14.2 14.6L12 21.5L9.8 14.6L2.5 12L9.8 9.4L12 2.5Z"
            fill="#eab308"
            fillOpacity="0.88"
          />
        </svg>
      );
    }
    return (
      <svg {...commonSvgProps}>
        <path
          d="M15.8 17.6C12.2 17.6 9.3 14.7 9.3 11.1C9.3 8.1 11.3 5.5 14.1 4.7C13.4 4.5 12.7 4.4 11.9 4.4C7.7 4.4 4.4 7.7 4.4 11.9C4.4 16.1 7.7 19.4 11.9 19.4C14.3 19.4 16.4 18.3 17.8 16.6C17.2 17.2 16.5 17.6 15.8 17.6Z"
          fill={color}
          fillOpacity="0.88"
        />
        <circle cx="17" cy="8.5" r="1.6" fill="#eab308" />
      </svg>
    );
  }

  if (type === 'christmas') {
    if (index % 3 === 0) {
      return (
        <svg {...commonSvgProps}>
          <circle cx="12" cy="13" r="6.5" fill="#dc2626" fillOpacity="0.85" />
          <rect x="10" y="4.5" width="4" height="2.5" rx="0.8" fill="#eab308" />
        </svg>
      );
    }
    return (
      <svg {...commonSvgProps}>
        <path d="M12 3L17.5 11H14.5L19 18H5L9.5 11H6.5L12 3Z" fill={color} fillOpacity="0.86" />
        <rect x="10.6" y="18" width="2.8" height="3" fill="#92400e" />
      </svg>
    );
  }

  if (type === 'newyear') {
    return (
      <svg {...commonSvgProps}>
        <path
          d="M12 2L14.5 9.2L22 10.2L16.2 15.1L17.9 22L12 18.2L6.1 22L7.8 15.1L2 10.2L9.5 9.2L12 2Z"
          fill={index % 2 === 0 ? color : '#f59e0b'}
          fillOpacity="0.88"
        />
      </svg>
    );
  }

  if (type === 'rakhi') {
    return (
      <svg {...commonSvgProps}>
        <line x1="2" y1="12" x2="22" y2="12" stroke="#dc2626" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="12" cy="12" r="5.5" fill={color} fillOpacity="0.88" stroke="#fef08a" strokeWidth="1.2" />
        <circle cx="12" cy="12" r="2.2" fill="#dc2626" />
      </svg>
    );
  }

  if (type === 'sankranti') {
    const kiteColor = index % 5 === 0 ? color : KITE_PALETTE[index % KITE_PALETTE.length];
    return (
      <svg {...commonSvgProps}>
        <path d="M12 3L20 11L12 19L4 11L12 3Z" fill={kiteColor} fillOpacity="0.84" />
        <path d="M12 19L9.5 22.5H14.5L12 19Z" fill={kiteColor} fillOpacity="0.7" />
        <line x1="12" y1="3" x2="12" y2="19" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1" />
      </svg>
    );
  }

  if (type === 'patriot') {
    const triColor = PATRIOT_PALETTE[index % PATRIOT_PALETTE.length];
    return (
      <svg {...commonSvgProps}>
        <rect
          x="6.5"
          y="4.5"
          width="11"
          height="15"
          rx="2.5"
          transform="rotate(18 12 12)"
          fill={triColor}
          fillOpacity="0.88"
        />
      </svg>
    );
  }

  if (type === 'sparkles' || type === 'stars') {
    return (
      <svg {...commonSvgProps}>
        <path
          d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z"
          fill={color}
          fillOpacity="0.88"
        />
      </svg>
    );
  }

  if (type === 'petals') {
    return (
      <svg {...commonSvgProps}>
        <path
          d="M12 3C16.5 6.5 18 12.5 14 18C11.5 21 8.5 20.5 7 17.5C5 13 7 7 12 3Z"
          fill={color}
          fillOpacity="0.78"
        />
      </svg>
    );
  }

  if (type === 'hearts') {
    return (
      <svg {...commonSvgProps}>
        <path
          d="M12 20.5C12 20.5 4 15.1 4 9.5C4 6.8 6.1 4.8 8.6 4.8C10.2 4.8 11.4 5.7 12 6.8C12.6 5.7 13.8 4.8 15.4 4.8C17.9 4.8 20 6.8 20 9.5C20 15.1 12 20.5 12 20.5Z"
          fill={color}
          fillOpacity="0.82"
        />
      </svg>
    );
  }

  if (type === 'confetti') {
    const confettiColor = index % 5 === 0 ? color : CONFETTI_PALETTE[index % CONFETTI_PALETTE.length];
    return (
      <svg {...commonSvgProps}>
        <rect
          x="7"
          y="4"
          width="10"
          height="16"
          rx="2.5"
          transform="rotate(20 12 12)"
          fill={confettiColor}
          fillOpacity="0.85"
        />
      </svg>
    );
  }

  // Default: Delicate 6-branch Snowflake (Tanishq style)
  return (
    <svg {...commonSvgProps}>
      <g stroke={color} strokeWidth="1.6" strokeLinecap="round">
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="3.34" y1="7" x2="20.66" y2="17" />
        <line x1="20.66" y1="7" x2="3.34" y2="17" />
        <path d="M9.5 4.5L12 6.8L14.5 4.5" />
        <path d="M9.5 19.5L12 17.2L14.5 19.5" />
      </g>
    </svg>
  );
}

export default function SeasonalEffectOverlay({ storeSettings }) {
  const location = useLocation();
  const cfg = storeSettings?.seasonalEffect;

  const isEnabled = Boolean(cfg?.enabled);
  const rawType = cfg?.type || 'snow';
  const type = cfg?.shape
    ? cfg.shape
    : BUILT_IN_SHAPES.has(rawType)
      ? rawType
      : 'custom';
  const intensity = cfg?.intensity || 'medium';
  const speed = cfg?.speed || 'normal';
  const color = cfg?.color || '#8b77f2';
  const customSymbol = cfg?.customSymbol || '❄';
  const customImageUrl = cfg?.customImageUrl || '';

  const isHomeActive = isEnabled && location.pathname === '/';
  const [hasActivated, setHasActivated] = useState(false);
  const [isScrolledPastHero, setIsScrolledPastHero] = useState(false);

  useEffect(() => {
    if (!isHomeActive) {
      setIsScrolledPastHero(false);
      return undefined;
    }

    const getScrollThreshold = () => Math.max(360, Math.round(window.innerHeight * 0.45));

    const handleScroll = () => {
      const passed = window.scrollY >= getScrollThreshold();
      setIsScrolledPastHero(passed);
      if (passed) {
        setHasActivated(true);
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [isHomeActive]);

  const particles = useMemo(() => {
    const count = COUNT_BY_INTENSITY[intensity] || COUNT_BY_INTENSITY.medium;
    const [minDur, maxDur] = DURATION_RANGE_BY_SPEED[speed] || DURATION_RANGE_BY_SPEED.normal;

    return Array.from({ length: count }).map((_, idx) => {
      const r1 = pseudoRandom(idx + 1);
      const r2 = pseudoRandom(idx + 101);
      const r3 = pseudoRandom(idx + 201);
      const r4 = pseudoRandom(idx + 301);
      const r5 = pseudoRandom(idx + 401);

      const leftPct = +(r1 * 98 + 1).toFixed(2);
      const duration = +(minDur + r2 * (maxDur - minDur)).toFixed(2);
      const delay = +(-r3 * duration).toFixed(2);
      const size = Math.round(9 + r4 * 9); // 9px to 18px
      const opacity = +(0.45 + r5 * 0.45).toFixed(2);
      const swayDuration = +(3.2 + r4 * 3.5).toFixed(2);
      const isDot = type === 'snow' && idx % 5 === 0;

      return {
        id: idx,
        leftPct,
        duration,
        delay,
        size,
        opacity,
        swayDuration,
        isDot,
      };
    });
  }, [intensity, speed, type]);

  if (!isHomeActive) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[35] overflow-hidden transition-opacity duration-700 ease-out ${
        isScrolledPastHero ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {hasActivated &&
        particles.map((p) => (
          <div
            key={p.id}
            className="fb-seasonal-fall absolute top-0"
            style={{
              left: `${p.leftPct}%`,
              opacity: p.opacity,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
            }}
          >
            <div
              className="fb-seasonal-sway"
              style={{
                animationDuration: `${p.swayDuration}s`,
              }}
            >
              {renderShape(type, p.size, color, p.isDot, customSymbol, customImageUrl, p.id)}
            </div>
          </div>
        ))}
    </div>
  );
}
