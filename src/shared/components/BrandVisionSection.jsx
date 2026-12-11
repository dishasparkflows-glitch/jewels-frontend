import { useMemo } from 'react';
import FontPicker from 'react-fontpicker-ts';

const CUSTOM_LOCAL_FONTS = [
  {
    name: 'Adelia',
    category: 'handwriting',
    sane: 'adelia',
    cased: 'Adelia',
    variants: ['0,400'],
    isLocal: true,
  },
];

const IGNORED_FONT_NAMES = new Set([
  '',
  'inherit',
  'initial',
  'unset',
  'default',
  'sans-serif',
  'serif',
  'cursive',
  'monospace',
  'fantasy',
  'system-ui',
  '-apple-system',
  'georgia',
  'arial',
  'times new roman',
  'adelia',
]);

function resolveFontCss(fontFamily = '') {
  const clean = typeof fontFamily === 'string' ? fontFamily.trim() : '';
  if (!clean || clean === 'inherit') return undefined;
  if (clean.toLowerCase() === 'adelia') return "'Adelia', 'Great Vibes', cursive";
  if (/[,']/g.test(clean)) return clean;
  return `'${clean}', sans-serif`;
}

function extractGoogleFonts(titleStyle, descriptionStyle, safeTitle, safeDescription) {
  const names = new Set();
  const addCandidate = (raw) => {
    const clean = typeof raw === 'string' ? raw.replace(/['"]/g, '').split(',')[0].trim() : '';
    if (!clean || IGNORED_FONT_NAMES.has(clean.toLowerCase())) return;
    names.add(clean);
  };

  addCandidate(titleStyle?.fontFamily);
  addCandidate(descriptionStyle?.fontFamily);

  const html = `${safeTitle || ''} ${safeDescription || ''}`;
  const rx = /font-family\s*:\s*([^;"]+)/gi;
  let match;
  while ((match = rx.exec(html)) !== null) {
    addCandidate(match[1]);
  }

  return Array.from(names);
}

const DEFAULT_TITLE_STYLE = {
  fontFamily: 'Adelia',
  fontSize: 28,
  fontWeight: '400',
  fontStyle: 'normal',
  textAlign: 'center',
  textTransform: 'none',
  color: '#1a1a1a',
  letterSpacing: 0.5,
  lineHeight: 1.3,
};

const DEFAULT_DESCRIPTION_STYLE = {
  fontFamily: 'inherit',
  fontSize: 16,
  fontWeight: '400',
  fontStyle: 'normal',
  textAlign: 'center',
  textTransform: 'none',
  color: '#6D6D6D',
  letterSpacing: 0.3,
  lineHeight: 1.7,
};

const ALLOWED_TAGS = new Set([
  'p', 'br', 'div', 'span', 'strong', 'b', 'em', 'i', 'u', 's', 'strike',
  'sub', 'sup', 'a', 'ul', 'ol', 'li', 'blockquote', 'font', 'h1', 'h2', 'h3', 'h4',
]);

const ALLOWED_CSS_PROPS = new Set([
  'color', 'background-color', 'font-family', 'font-size', 'font-weight',
  'font-style', 'text-decoration', 'text-align', 'letter-spacing', 'line-height',
]);

function sanitizeStyleAttr(rawStyle = '') {
  return String(rawStyle)
    .split(';')
    .map((decl) => {
      const colonIdx = decl.indexOf(':');
      if (colonIdx === -1) return '';
      const prop = decl.slice(0, colonIdx).trim().toLowerCase();
      const val = decl.slice(colonIdx + 1).trim();
      if (!ALLOWED_CSS_PROPS.has(prop) || !val) return '';
      if (/url\s*\(|expression\s*\(|javascript:|vbscript:|behavior\s*:|-moz-binding|[<>]/i.test(val)) {
        return '';
      }
      return `${prop}: ${val.replace(/"/g, "'")}`;
    })
    .filter(Boolean)
    .join('; ');
}

function sanitizeFormattedHtml(raw = '') {
  if (typeof raw !== 'string') return '';
  let html = raw
    .replace(/<(script|style|iframe|object|embed|svg|link|meta|form)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|svg|link|meta|form)[^>]*\/?>/gi, '');

  html = html.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (full, tagRaw, attrsRaw) => {
    const tag = tagRaw.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return '';
    if (full.startsWith('</')) return `</${tag}>`;

    const safeAttrs = [];
    const attrRegex = /([a-z0-9-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;
    let match;
    while ((match = attrRegex.exec(attrsRaw)) !== null) {
      const attrName = match[1].toLowerCase();
      const attrVal = (match[2] ?? match[3] ?? match[4] ?? '').trim();
      if (attrName.startsWith('on')) continue;

      if (attrName === 'style') {
        const cleaned = sanitizeStyleAttr(attrVal);
        if (cleaned) safeAttrs.push(`style="${cleaned}"`);
      } else if (attrName === 'href' && tag === 'a') {
        if (/^(https?:\/\/|\/|mailto:|tel:)/i.test(attrVal)) {
          safeAttrs.push(`href="${attrVal.replace(/"/g, '&quot;')}"`);
        }
      } else if (attrName === 'target' && tag === 'a') {
        if (attrVal === '_blank' || attrVal === '_self') safeAttrs.push(`target="${attrVal}"`);
      } else if (attrName === 'color' && tag === 'font') {
        if (/^#[0-9a-f]{3,8}$/i.test(attrVal)) safeAttrs.push(`color="${attrVal}"`);
      } else if (attrName === 'face' && tag === 'font') {
        const face = attrVal.replace(/[^a-z0-9\s,'"-]/gi, '');
        if (face) safeAttrs.push(`face="${face.replace(/"/g, "'")}"`);
      } else if (attrName === 'size' && tag === 'font') {
        const n = Number(attrVal);
        if (Number.isFinite(n)) safeAttrs.push(`size="${Math.min(7, Math.max(1, n))}"`);
      } else if (attrName === 'align') {
        if (['left', 'center', 'right', 'justify'].includes(attrVal.toLowerCase())) {
          safeAttrs.push(`align="${attrVal.toLowerCase()}"`);
        }
      }
    }

    if (tag === 'a') {
      safeAttrs.push('rel="noopener noreferrer"');
    }

    return tag === 'br'
      ? '<br />'
      : `<${tag}${safeAttrs.length ? ` ${safeAttrs.join(' ')}` : ''}>`;
  });

  return html.trim();
}

function hasVisibleHtmlText(html = '') {
  return html
    .replace(/<br\s*\/?>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .trim().length > 0;
}

function buildResponsiveBlockStyle(styleCfg = {}, fallback = {}, minMobileRatio = 0.56) {
  const merged = { ...fallback, ...(styleCfg || {}) };
  const maxPx = Number(merged.fontSize) || fallback.fontSize;
  const minPx = Math.max(11, Math.round(maxPx * minMobileRatio));
  const vwFactor = Number(((maxPx - minPx) / 9.5).toFixed(2));
  return {
    fontFamily: resolveFontCss(merged.fontFamily),
    fontSize: `clamp(${minPx}px, ${minPx}px + ${vwFactor}vw, ${maxPx}px)`,
    fontWeight: merged.fontWeight || fallback.fontWeight,
    fontStyle: merged.fontStyle || 'normal',
    textAlign: merged.textAlign || fallback.textAlign,
    textTransform: merged.textTransform || 'none',
    color: merged.color || fallback.color,
    letterSpacing: `${Number(merged.letterSpacing ?? fallback.letterSpacing ?? 0)}px`,
    lineHeight: String(merged.lineHeight ?? fallback.lineHeight ?? 1.5),
  };
}

export default function BrandVisionSection({
  storeSettings,
  requireTemplateOptIn = false,
  sectionClassName = 'bg-white pt-[30px] pb-[20px] sm:pt-[40px] sm:pb-[30px] lg:pt-[54px] lg:pb-[32px]',
}) {
  const bv = storeSettings?.brandVision || {};
  const isDisabled = bv.isEnabled === false || (requireTemplateOptIn && bv.showOnAllTemplates !== true);

  const rawTitle = typeof bv.title === 'string' ? bv.title : '';
  const rawDescription = typeof bv.description === 'string' ? bv.description : '';

  const safeTitle = useMemo(() => sanitizeFormattedHtml(rawTitle), [rawTitle]);
  const safeDescription = useMemo(() => sanitizeFormattedHtml(rawDescription), [rawDescription]);

  const showTitle = !isDisabled && hasVisibleHtmlText(safeTitle);
  const showDesc = !isDisabled && hasVisibleHtmlText(safeDescription);

  const fontsToLoad = useMemo(
    () =>
      !showTitle && !showDesc
        ? []
        : extractGoogleFonts(bv.titleStyle, bv.descriptionStyle, safeTitle, safeDescription),
    [showTitle, showDesc, bv.titleStyle, bv.descriptionStyle, safeTitle, safeDescription]
  );

  if (!showTitle && !showDesc) return null;

  const titleStyle = buildResponsiveBlockStyle(bv.titleStyle, DEFAULT_TITLE_STYLE, 0.54);
  const descriptionStyle = buildResponsiveBlockStyle(
    bv.descriptionStyle,
    DEFAULT_DESCRIPTION_STYLE,
    0.69
  );

  return (
    <section className={sectionClassName}>
      {fontsToLoad.length > 0 && (
        <FontPicker loaderOnly loadFonts={fontsToLoad} localFonts={CUSTOM_LOCAL_FONTS} />
      )}
      <div className="mx-auto max-w-[1100px] px-4 sm:px-10">
        {showTitle && (
          <h2
            style={titleStyle}
            className="break-words mb-[22px] sm:mb-[30px] lg:mb-[36px] [&_p]:my-0.5 [&_a]:underline"
            dangerouslySetInnerHTML={{ __html: safeTitle }}
          />
        )}
        {showDesc && (
          <div
            style={descriptionStyle}
            className="mx-auto max-w-[1064px] break-words [&_p]:my-1 [&_a]:underline [&_ul]:list-disc [&_ul]:list-inside [&_ol]:list-decimal [&_ol]:list-inside"
            dangerouslySetInnerHTML={{ __html: safeDescription }}
          />
        )}
      </div>
    </section>
  );
}
