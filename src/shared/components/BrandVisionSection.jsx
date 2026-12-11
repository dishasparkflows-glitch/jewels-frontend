const BRAND_VISION_FONT_MAP = {
  adelia: "'Adelia', 'Great Vibes', cursive",
  'great-vibes': "'Great Vibes', cursive",
  'alex-brush': "'Alex Brush', cursive",
  allura: "'Allura', cursive",
  parisienne: "'Parisienne', cursive",
  sacramento: "'Sacramento', cursive",
  'pinyon-script': "'Pinyon Script', cursive",
  'dancing-script': "'Dancing Script', cursive",
  pacifico: "'Pacifico', cursive",
  satisfy: "'Satisfy', cursive",
  tangerine: "'Tangerine', cursive",
  playfair: "'Playfair Display', Georgia, serif",
  cormorant: "'Cormorant Garamond', Georgia, serif",
  cinzel: "'Cinzel', Georgia, serif",
  'cinzel-decorative': "'Cinzel Decorative', Georgia, serif",
  'bodoni-moda': "'Bodoni Moda', Georgia, serif",
  'dm-serif': "'DM Serif Display', Georgia, serif",
  'eb-garamond': "'EB Garamond', Georgia, serif",
  lora: "'Lora', Georgia, serif",
  merriweather: "'Merriweather', Georgia, serif",
  'libre-baskerville': "'Libre Baskerville', Georgia, serif",
  prata: "'Prata', Georgia, serif",
  marcellus: "'Marcellus', Georgia, serif",
  unna: "'Unna', Georgia, serif",
  italiana: "'Italiana', Georgia, serif",
  poppins: "'Poppins', sans-serif",
  montserrat: "'Montserrat', sans-serif",
  tenor: "'Tenor Sans', 'Playfair Display', sans-serif",
  mulish: "'Mulish', 'Poppins', sans-serif",
  'plus-jakarta': "'Plus Jakarta Sans', sans-serif",
  inter: "'Inter', sans-serif",
  lato: "'Lato', sans-serif",
  raleway: "'Raleway', sans-serif",
  jost: "'Jost', sans-serif",
  'dm-sans': "'DM Sans', sans-serif",
  josefin: "'Josefin Sans', sans-serif",
  nunito: "'Nunito Sans', sans-serif",
  'open-sans': "'Open Sans', sans-serif",
  roboto: "'Roboto', sans-serif",
  oswald: "'Oswald', sans-serif",
  inherit: 'inherit',
};

const DEFAULT_TITLE = 'Your Vision. Our Craftsmanship';
const DEFAULT_DESCRIPTION =
  'At Ouros Jewels, We Offer Beautifully Crafted Fine Jewelry That Blends Timeless Elegance With Modern Sophistication. Each Piece Is Designed With Care To Mark Life\u2019s Special Occasions And Become Part Of Your Story.';

const DEFAULT_TITLE_STYLE = {
  fontFamily: 'adelia',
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
    fontFamily: BRAND_VISION_FONT_MAP[merged.fontFamily] || undefined,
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
  if (bv.isEnabled === false) return null;
  if (requireTemplateOptIn && bv.showOnAllTemplates !== true) return null;

  const rawTitle = typeof bv.title === 'string' ? bv.title : DEFAULT_TITLE;
  const rawDescription =
    typeof bv.description === 'string' ? bv.description : DEFAULT_DESCRIPTION;

  const safeTitle = sanitizeFormattedHtml(rawTitle);
  const safeDescription = sanitizeFormattedHtml(rawDescription);

  const showTitle = hasVisibleHtmlText(safeTitle);
  const showDesc = hasVisibleHtmlText(safeDescription);
  if (!showTitle && !showDesc) return null;

  const titleStyle = buildResponsiveBlockStyle(bv.titleStyle, DEFAULT_TITLE_STYLE, 0.54);
  const descriptionStyle = buildResponsiveBlockStyle(
    bv.descriptionStyle,
    DEFAULT_DESCRIPTION_STYLE,
    0.69
  );

  return (
    <section className={sectionClassName}>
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
