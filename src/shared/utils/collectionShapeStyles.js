export const DEFAULT_CUSTOM_LAYOUT_CONFIG = {
  gridStyle: 'grid_4',
  shape: 'rounded',
  sides: 6,
  rotation: 0,
  cornerRadius: 20,
  corners: { tl: 16, tr: 16, br: 16, bl: 16 },
  aspectRatio: '4/3',
  labelStyle: 'gradient',
  gap: 'normal',
  frameStyle: 'clean',
  customClipPath: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)',
};

export const SVG_SHAPE_PATHS = {
  heart:
    'M0.5,0.92 C0.2,0.74 0.02,0.52 0.02,0.3 C0.02,0.14 0.14,0.04 0.28,0.04 C0.38,0.04 0.46,0.1 0.5,0.18 C0.54,0.1 0.62,0.04 0.72,0.04 C0.86,0.04 0.98,0.14 0.98,0.3 C0.98,0.52 0.8,0.74 0.5,0.92 Z',
  teardrop:
    'M0.5,0.03 C0.65,0.22 0.92,0.48 0.92,0.68 C0.92,0.85 0.73,0.97 0.5,0.97 C0.27,0.97 0.08,0.85 0.08,0.68 C0.08,0.48 0.35,0.22 0.5,0.03 Z',
  marquise:
    'M0.5,0.02 C0.78,0.18 0.92,0.36 0.92,0.5 C0.92,0.64 0.78,0.82 0.5,0.98 C0.22,0.82 0.08,0.64 0.08,0.5 C0.08,0.36 0.22,0.18 0.5,0.02 Z',
  cushion:
    'M0.5,0.02 C0.88,0.02 0.98,0.12 0.98,0.5 C0.98,0.88 0.88,0.98 0.5,0.98 C0.12,0.98 0.02,0.88 0.02,0.5 C0.02,0.12 0.12,0.02 0.5,0.02 Z',
  shield:
    'M0.5,0.03 L0.92,0.14 L0.92,0.52 C0.92,0.75 0.72,0.9 0.5,0.97 C0.28,0.9 0.08,0.75 0.08,0.52 L0.08,0.14 Z',
  scallop:
    'M0.5,0.14 C0.56,0.02 0.78,0.02 0.82,0.18 C0.98,0.22 0.98,0.44 0.86,0.5 C0.98,0.56 0.98,0.78 0.82,0.82 C0.78,0.98 0.56,0.98 0.5,0.86 C0.44,0.98 0.22,0.98 0.18,0.82 C0.02,0.78 0.02,0.56 0.14,0.5 C0.02,0.44 0.02,0.22 0.18,0.18 C0.22,0.02 0.44,0.02 0.5,0.14 Z',
};

export const POLYGON_SHAPE_CLIPS = {
  diamond: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
  pentagon: 'polygon(50% 2%, 98% 36%, 79% 96%, 21% 96%, 2% 36%)',
  hexagon: 'polygon(50% 0%, 96% 24%, 96% 76%, 50% 100%, 4% 76%, 4% 24%)',
  octagon: 'polygon(14% 0%, 86% 0%, 100% 14%, 100% 86%, 86% 100%, 14% 100%, 0% 86%, 0% 14%)',
  star: 'polygon(50% 0%, 62% 24%, 86% 14%, 76% 38%, 100% 50%, 76% 62%, 86% 86%, 62% 76%, 50% 100%, 38% 76%, 14% 86%, 24% 62%, 0% 50%, 24% 38%, 14% 14%, 38% 24%)',
  ticket: 'polygon(10% 0%, 90% 0%, 93% 7%, 100% 10%, 100% 90%, 93% 93%, 90% 100%, 10% 100%, 7% 93%, 0% 90%, 0% 10%, 7% 7%)',
};

/**
 * Generates an N-sided regular CSS polygon clip-path rotated by `rotationDeg`.
 */
export function buildRegularPolygonClip(sides = 6, rotationDeg = 0) {
  const count = Math.max(3, Math.min(16, Number(sides) || 6));
  const offsetRad = ((Number(rotationDeg) || 0) - 90) * (Math.PI / 180);
  const points = [];
  for (let i = 0; i < count; i += 1) {
    const angle = offsetRad + (i * 2 * Math.PI) / count;
    const x = Math.round((50 + 49 * Math.cos(angle)) * 10) / 10;
    const y = Math.round((50 + 49 * Math.sin(angle)) * 10) / 10;
    points.push(`${x}% ${y}%`);
  }
  return `polygon(${points.join(', ')})`;
}

/**
 * Validates user-entered CSS clip-path functions (polygon, ellipse, circle, inset)
 * so unsafe values cannot break styles or inject declarations.
 */
export function sanitizeCssClipPath(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 600) return '';
  const safePattern = /^(polygon|ellipse|circle|inset)\([0-9a-zA-Z%,.\s+-]+\)$/;
  return safePattern.test(trimmed) ? trimmed : '';
}

/**
 * Resolves CSS style & optional SVG clipPath definition for a tile frame shape.
 */
export function resolveShapePresentation(shape, cfg = {}, svgClipId = '') {
  const merged = { ...DEFAULT_CUSTOM_LAYOUT_CONFIG, ...(cfg || {}) };

  if (SVG_SHAPE_PATHS[shape]) {
    return {
      style: svgClipId ? { clipPath: `url(#${svgClipId})` } : undefined,
      svgPath: SVG_SHAPE_PATHS[shape],
    };
  }

  if (POLYGON_SHAPE_CLIPS[shape]) {
    return {
      style: { clipPath: POLYGON_SHAPE_CLIPS[shape] },
      svgPath: null,
    };
  }

  if (shape === 'ngon') {
    return {
      style: { clipPath: buildRegularPolygonClip(merged.sides, merged.rotation) },
      svgPath: null,
    };
  }

  if (shape === 'custom_clip') {
    const safeClip = sanitizeCssClipPath(merged.customClipPath) || POLYGON_SHAPE_CLIPS.pentagon;
    return {
      style: { clipPath: safeClip },
      svgPath: null,
    };
  }

  if (shape === 'custom_corners') {
    const c = merged.corners || DEFAULT_CUSTOM_LAYOUT_CONFIG.corners;
    const tl = Math.max(0, Math.min(50, Number(c.tl ?? 16)));
    const tr = Math.max(0, Math.min(50, Number(c.tr ?? 16)));
    const br = Math.max(0, Math.min(50, Number(c.br ?? 16)));
    const bl = Math.max(0, Math.min(50, Number(c.bl ?? 16)));
    return {
      style: { borderRadius: `${tl}% ${tr}% ${br}% ${bl}%` },
      svgPath: null,
    };
  }

  const radiusStyles = {
    square: { borderRadius: '0px' },
    circle: { borderRadius: '9999px' },
    oval: { borderRadius: '50%' },
    arch: { borderRadius: '9999px 9999px 14px 14px' },
    pill: { borderRadius: '9999px' },
    leaf: { borderRadius: '44px 12px 44px 12px' },
    rounded: { borderRadius: `${Math.max(0, Math.min(64, Number(merged.cornerRadius ?? 20)))}px` },
  };

  return {
    style: radiusStyles[shape] || radiusStyles.rounded,
    svgPath: null,
  };
}
