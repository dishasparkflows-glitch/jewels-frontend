import { useId } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { getMediaUrl } from '../../frontends/frontend-a/utils/imageUrl';
import {
  DEFAULT_CUSTOM_LAYOUT_CONFIG,
  resolveShapePresentation,
} from '../utils/collectionShapeStyles';

const SHAPED_GRID_PRESETS = {
  diamond_tiles: 'diamond',
  octagon_facets: 'octagon',
  hexagon_facets: 'hexagon',
  heart_lockets: 'heart',
  teardrop_pear: 'teardrop',
  marquise_eyes: 'marquise',
  cushion_squircles: 'cushion',
  shield_crests: 'shield',
  starburst_gems: 'star',
  scallop_florals: 'scallop',
  ticket_notches: 'ticket',
  pentagon_gems: 'pentagon',
};

const ASPECT_RATIO_CLASS = {
  '1/1': 'aspect-square',
  '3/4': 'aspect-[3/4]',
  '4/3': 'aspect-[4/3]',
  '5/4': 'aspect-[5/4]',
  '16/10': 'aspect-[16/10]',
  '2/3': 'aspect-[2/3]',
};

const GAP_CLASS = {
  compact: 'gap-2.5 sm:gap-3',
  normal: 'gap-4 sm:gap-5',
  airy: 'gap-6 sm:gap-8',
};

function ShapedMediaFrame({
  shape = 'rounded',
  config = DEFAULT_CUSTOM_LAYOUT_CONFIG,
  clipId,
  aspectClass = 'aspect-square',
  img,
  alt,
  cover = false,
  frameStyle = 'clean',
  labelStyle = 'below',
  className = '',
}) {
  const { style, svgPath } = resolveShapePresentation(shape, config, clipId);
  const isGeometricClip = Boolean(
    svgPath ||
      ['diamond', 'pentagon', 'hexagon', 'octagon', 'star', 'ticket', 'ngon', 'custom_clip'].includes(shape)
  );

  const wrapperFrameClass =
    frameStyle === 'matted'
      ? 'rounded-2xl border border-stone-200/80 bg-white p-2.5 sm:p-3 shadow-xs group-hover:shadow-md transition-all duration-300'
      : frameStyle === 'bordered' && !isGeometricClip
      ? 'border border-stone-200/90 bg-white p-1.5 shadow-xs group-hover:shadow-md transition-all duration-300'
      : '';

  const innerFrameStyle = frameStyle === 'bordered' && !isGeometricClip ? style : undefined;

  return (
    <Link to={img.link} className={`group relative flex flex-col items-center text-center ${wrapperFrameClass} ${className}`}>
      {svgPath && (
        <svg className="pointer-events-none absolute h-0 w-0 overflow-hidden" aria-hidden="true">
          <defs>
            <clipPath id={clipId} clipPathUnits="objectBoundingBox">
              <path d={svgPath} />
            </clipPath>
          </defs>
        </svg>
      )}

      <div
        className={`relative w-full overflow-hidden bg-stone-100 shadow-xs group-hover:shadow-md transition-all duration-300 ${aspectClass}`}
        style={frameStyle === 'bordered' && !isGeometricClip ? innerFrameStyle : style}
      >
        <div className="h-full w-full overflow-hidden" style={frameStyle === 'bordered' && !isGeometricClip ? style : undefined}>
          <TileMedia src={img.url} alt={alt} cover={cover} />
        </div>

        {labelStyle === 'gradient' && img.categoryName && !isGeometricClip && (
          <div className="absolute inset-x-0 bottom-0 z-20 p-3 bg-gradient-to-t from-black/65 via-black/20 to-transparent text-left">
            <span className="text-xs sm:text-sm font-medium tracking-wide text-white">{img.categoryName}</span>
          </div>
        )}
      </div>

      {(labelStyle === 'pill' || (labelStyle === 'gradient' && isGeometricClip)) && img.categoryName && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-2">
          <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-semibold uppercase tracking-wider text-stone-900 shadow-sm truncate max-w-[90%]">
            {img.categoryName}
          </span>
        </div>
      )}

      {labelStyle === 'below' && img.categoryName && (
        <span className="mt-2.5 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
      )}
    </Link>
  );
}

ShapedMediaFrame.propTypes = {
  shape: PropTypes.string,
  config: PropTypes.object,
  clipId: PropTypes.string.isRequired,
  aspectClass: PropTypes.string,
  img: PropTypes.object.isRequired,
  alt: PropTypes.string,
  cover: PropTypes.bool,
  frameStyle: PropTypes.string,
  labelStyle: PropTypes.string,
  className: PropTypes.string,
};

/**
 * Renders full uncropped image (object-contain) over an ambient blurred copy
 * of the same image so any aspect ratio fits any frame/shape without cutting text.
 */
function TileMedia({ src, alt, imgClassName = '', cover = false }) {
  const resolved = getMediaUrl(src);
  if (cover) {
    return (
      <img
        src={resolved}
        alt={alt}
        loading="lazy"
        className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] ${imgClassName}`}
      />
    );
  }
  return (
    <div className="relative h-full w-full overflow-hidden">
      <img
        src={resolved}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl opacity-75 pointer-events-none"
      />
      <img
        src={resolved}
        alt={alt}
        loading="lazy"
        className={`relative z-10 h-full w-full object-contain transition-transform duration-700 group-hover:scale-[1.03] ${imgClassName}`}
      />
    </div>
  );
}

TileMedia.propTypes = {
  src: PropTypes.string,
  alt: PropTypes.string,
  imgClassName: PropTypes.string,
  cover: PropTypes.bool,
};

export default function CollectionBannerLayout({
  layout = 'bento_collage',
  layoutConfig = null,
  tiles = [],
  collectionTitle = '',
  idPrefix = 'col',
}) {
  const uniqueClipUid = useId().replace(/:/g, '');
  if (!Array.isArray(tiles) || tiles.length === 0) return null;

  const tileClass =
    'group relative block overflow-hidden rounded-2xl sm:rounded-[22px] bg-stone-100 shadow-2xs hover:shadow-md transition-shadow duration-300';

  if (layout === 'custom') {
    const cfg = { ...DEFAULT_CUSTOM_LAYOUT_CONFIG, ...(layoutConfig || {}) };
    const shape = cfg.shape || 'rounded';
    const gapCls = GAP_CLASS[cfg.gap] || GAP_CLASS.normal;
    const aspectCls = ASPECT_RATIO_CLASS[cfg.aspectRatio] || ASPECT_RATIO_CLASS['4/3'];
    const labelStyle = cfg.labelStyle || 'gradient';
    const frameStyle = cfg.frameStyle || 'clean';
    const gridStyle = cfg.gridStyle || 'grid_4';

    const renderTile = (img, idx, extraClass = '', overrideAspect = null, cover = false) => (
      <ShapedMediaFrame
        key={`${idPrefix}-custom-${idx}`}
        shape={shape}
        config={cfg}
        clipId={`${uniqueClipUid}-custom-${idx}`}
        aspectClass={overrideAspect || aspectCls}
        img={img}
        alt={img.categoryName || `${collectionTitle} ${idx + 1}`}
        cover={cover}
        frameStyle={frameStyle}
        labelStyle={labelStyle}
        className={extraClass}
      />
    );

    if (gridStyle === 'grid_2x2') {
      return (
        <div className={`grid grid-cols-1 md:grid-cols-2 ${gapCls}`}>
          {tiles.slice(0, 4).map((img, idx) => renderTile(img, idx))}
        </div>
      );
    }

    if (gridStyle === 'grid_3') {
      return (
        <div className={`grid grid-cols-1 sm:grid-cols-3 ${gapCls}`}>
          {tiles.slice(0, 3).map((img, idx) => renderTile(img, idx))}
        </div>
      );
    }

    if (gridStyle === 'bento' && tiles.length >= 4) {
      const [t1, t2, t3, t4] = tiles;
      return (
        <div className={`grid grid-cols-1 lg:grid-cols-2 ${gapCls}`}>
          <div className={`grid grid-cols-2 ${gapCls}`}>
            {renderTile(t1, 0, '', 'aspect-square', true)}
            {renderTile(t2, 1, '', 'aspect-square', true)}
            {renderTile(t3, 2, 'col-span-2', 'aspect-[2/1]', true)}
          </div>
          {renderTile(t4, 3, 'h-full', 'aspect-[2/1] lg:aspect-auto lg:h-full', true)}
        </div>
      );
    }

    if (gridStyle === 'bento_reverse' && tiles.length >= 4) {
      const [t1, t2, t3, t4] = tiles;
      return (
        <div className={`grid grid-cols-1 lg:grid-cols-2 ${gapCls}`}>
          {renderTile(t1, 0, 'h-full', 'aspect-[2/1] lg:aspect-auto lg:h-full', true)}
          <div className={`grid grid-cols-2 ${gapCls}`}>
            {renderTile(t2, 1, '', 'aspect-square', true)}
            {renderTile(t3, 2, '', 'aspect-square', true)}
            {renderTile(t4, 3, 'col-span-2', 'aspect-[2/1]', true)}
          </div>
        </div>
      );
    }

    if (gridStyle === 'hero_left') {
      const [hero, ...rest] = tiles;
      return (
        <div className={`grid grid-cols-1 lg:grid-cols-3 ${gapCls}`}>
          {renderTile(hero, 0, 'lg:col-span-2', 'aspect-[16/10] lg:h-full')}
          <div className={`grid grid-cols-3 lg:grid-cols-1 lg:grid-rows-3 ${gapCls}`}>
            {rest.slice(0, 3).map((img, idx) => renderTile(img, idx + 1, '', 'aspect-[4/3] lg:h-full'))}
          </div>
        </div>
      );
    }

    if (gridStyle === 'hero_top') {
      const [top, ...rest] = tiles;
      return (
        <div className="space-y-4 sm:space-y-5">
          {renderTile(top, 0, '', 'aspect-[21/9]')}
          <div className={`grid grid-cols-1 sm:grid-cols-3 ${gapCls}`}>
            {rest.slice(0, 3).map((img, idx) => renderTile(img, idx + 1))}
          </div>
        </div>
      );
    }

    if (gridStyle === 'center_spotlight' && tiles.length >= 4) {
      const [t1, t2, t3, t4] = tiles;
      return (
        <div className={`grid grid-cols-2 lg:grid-cols-12 items-stretch ${gapCls}`}>
          <div className={`col-span-2 lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 ${gapCls}`}>
            {renderTile(t1, 0, '', 'aspect-[4/3]')}
            {renderTile(t2, 1, '', 'aspect-[4/3]')}
          </div>
          <div className="col-span-1 lg:col-span-6">
            {renderTile(t3, 2, 'h-full', 'aspect-[4/3] lg:aspect-auto lg:h-full')}
          </div>
          <div className="col-span-1 lg:col-span-3">
            {renderTile(t4, 3, 'h-full', 'aspect-[4/3] lg:aspect-auto lg:h-full')}
          </div>
        </div>
      );
    }

    if (gridStyle === 'staggered') {
      return (
        <div className={`grid grid-cols-2 lg:grid-cols-4 pb-4 ${gapCls}`}>
          {tiles.slice(0, 4).map((img, idx) =>
            renderTile(img, idx, idx % 2 === 1 ? 'lg:translate-y-5' : '')
          )}
        </div>
      );
    }

    if (gridStyle === 'filmstrip') {
      return (
        <div className={`flex overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar ${gapCls}`}>
          {tiles.map((img, idx) =>
            renderTile(img, idx, 'w-[76%] sm:w-[46%] lg:w-[32%] shrink-0 snap-center')
          )}
        </div>
      );
    }

    if (gridStyle === 'stack') {
      return (
        <div className="space-y-4 sm:space-y-5">
          {tiles.map((img, idx) => renderTile(img, idx, '', 'aspect-[21/7]'))}
        </div>
      );
    }

    return (
      <div className={`grid grid-cols-2 lg:grid-cols-4 ${gapCls}`}>
        {tiles.slice(0, 4).map((img, idx) => renderTile(img, idx))}
      </div>
    );
  }

  if (layout === 'bento_collage_reverse') {
    const [t1, t2, t3, t4] = tiles;
    if (!t1 || !t2 || !t3 || !t4) return null;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 lg:aspect-[2/1]">
        <Link to={t1.link} className={`${tileClass} aspect-[2/1] lg:aspect-auto lg:h-full`}>
          <TileMedia src={t1.url} alt={t1.categoryName || `${collectionTitle} 1`} cover />
        </Link>
        <div className="grid grid-cols-2 grid-rows-[1fr_auto] gap-4 lg:gap-5 h-full">
          <Link to={t2.link} className={`${tileClass} aspect-square`}>
            <TileMedia src={t2.url} alt={t2.categoryName || `${collectionTitle} 2`} cover />
          </Link>
          <Link to={t3.link} className={`${tileClass} aspect-square`}>
            <TileMedia src={t3.url} alt={t3.categoryName || `${collectionTitle} 3`} cover />
          </Link>
          <Link to={t4.link} className={`${tileClass} col-span-2 aspect-[2/1]`}>
            <TileMedia src={t4.url} alt={t4.categoryName || `${collectionTitle} 4`} cover />
          </Link>
        </div>
      </div>
    );
  }

  if (layout === 'curated_grid_2x2') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className="group block rounded-2xl border border-stone-200/80 bg-white p-3.5 sm:p-4 shadow-2xs hover:shadow-md transition-all duration-300"
          >
            <div className="flex items-center justify-between gap-2 pb-3 px-0.5">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-stone-700 truncate">
                {img.categoryName || collectionTitle || 'CURATED COLLECTION'}
              </span>
              <span
                className="text-[10.5px] font-bold uppercase tracking-wider shrink-0 inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform"
                style={{ color: 'var(--btn-primary-bg, #6f57d2)' }}
              >
                EXPLORE &rsaquo;
              </span>
            </div>
            <div className="aspect-[16/8.5] w-full overflow-hidden rounded-xl bg-stone-100">
              <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            </div>
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'four_column_portrait') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[4/3]`}>
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            {img.categoryName && (
              <div className="absolute inset-x-0 bottom-0 z-20 p-3 bg-gradient-to-t from-black/65 via-black/20 to-transparent">
                <span className="text-xs sm:text-sm font-medium tracking-wide text-white">{img.categoryName}</span>
              </div>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'editorial_split') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[16/10]`}>
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'arch_showcase') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className="group flex flex-col items-center text-center">
            <div className="w-full aspect-square rounded-t-full rounded-b-2xl overflow-hidden border border-stone-200/80 bg-white p-1.5 shadow-xs group-hover:shadow-md transition-all duration-300">
              <div className="h-full w-full overflow-hidden rounded-t-full rounded-b-xl">
                <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
              </div>
            </div>
            {img.categoryName && (
              <span className="mt-2.5 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'circle_medallions') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className="group flex flex-col items-center text-center">
            <div className="w-full aspect-square rounded-full overflow-hidden border border-stone-200/80 bg-white p-2 shadow-xs group-hover:shadow-md transition-all duration-300">
              <div className="h-full w-full overflow-hidden rounded-full">
                <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
              </div>
            </div>
            {img.categoryName && (
              <span className="mt-3 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'oval_cameo') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className="group flex flex-col items-center text-center">
            <div className="w-full aspect-[4/3] rounded-[50%] overflow-hidden border border-stone-200/80 bg-white p-1.5 shadow-xs group-hover:shadow-md transition-all duration-300">
              <div className="h-full w-full overflow-hidden rounded-[50%]">
                <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
              </div>
            </div>
            {img.categoryName && (
              <span className="mt-2.5 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'pill_capsules') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className="group flex flex-col items-center text-center">
            <div className="w-full aspect-[5/4] rounded-full overflow-hidden border border-stone-200/80 bg-stone-100 shadow-xs group-hover:shadow-md transition-all duration-300">
              <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            </div>
            {img.categoryName && (
              <span className="mt-2.5 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (SHAPED_GRID_PRESETS[layout]) {
    const presetShape = SHAPED_GRID_PRESETS[layout];
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <ShapedMediaFrame
            key={`${idPrefix}-${idx}`}
            shape={presetShape}
            clipId={`${uniqueClipUid}-preset-${idx}`}
            aspectClass="aspect-square"
            img={img}
            alt={img.categoryName || `${collectionTitle} ${idx + 1}`}
            frameStyle="clean"
            labelStyle="below"
          />
        ))}
      </div>
    );
  }

  if (layout === 'center_spotlight' && tiles.length >= 4) {
    const [t1, t2, t3, t4] = tiles;
    return (
      <div className="grid grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="col-span-2 lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-4 sm:gap-5">
          <Link to={t1.link} className={`${tileClass} aspect-[4/3]`}>
            <TileMedia src={t1.url} alt={t1.categoryName || `${collectionTitle} 1`} />
          </Link>
          <Link to={t2.link} className={`${tileClass} aspect-[4/3]`}>
            <TileMedia src={t2.url} alt={t2.categoryName || `${collectionTitle} 2`} />
          </Link>
        </div>
        <Link to={t3.link} className={`${tileClass} col-span-1 lg:col-span-6 aspect-[4/3] lg:aspect-auto lg:h-full`}>
          <TileMedia src={t3.url} alt={t3.categoryName || `${collectionTitle} 3`} />
          {t3.categoryName && (
            <div className="absolute inset-x-0 bottom-0 z-20 p-4 bg-gradient-to-t from-black/65 via-black/20 to-transparent">
              <span className="text-sm sm:text-base font-medium tracking-wide text-white">{t3.categoryName}</span>
            </div>
          )}
        </Link>
        <Link to={t4.link} className={`${tileClass} col-span-1 lg:col-span-3 aspect-[4/3] lg:aspect-auto lg:h-full`}>
          <TileMedia src={t4.url} alt={t4.categoryName || `${collectionTitle} 4`} />
        </Link>
      </div>
    );
  }

  if (layout === 'tiered_arch_trio') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 py-4">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className={`group flex flex-col items-center text-center transition-transform duration-300 ${
              idx % 2 === 1 ? 'lg:-translate-y-4' : 'lg:translate-y-2'
            }`}
          >
            <div className="w-full aspect-[3/4] rounded-t-full rounded-b-2xl overflow-hidden border border-stone-200/90 bg-white p-1.5 shadow-xs group-hover:shadow-md transition-all duration-300">
              <div className="h-full w-full overflow-hidden rounded-t-full rounded-b-xl">
                <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
              </div>
            </div>
            {img.categoryName && (
              <span className="mt-2.5 text-xs sm:text-sm font-medium tracking-wide text-stone-800">{img.categoryName}</span>
            )}
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'diamond_mosaic') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <ShapedMediaFrame
            key={`${idPrefix}-${idx}`}
            shape={idx % 2 === 0 ? 'diamond' : 'octagon'}
            clipId={`${uniqueClipUid}-mosaic-${idx}`}
            aspectClass="aspect-square"
            img={img}
            alt={img.categoryName || `${collectionTitle} ${idx + 1}`}
            frameStyle="clean"
            labelStyle="below"
          />
        ))}
      </div>
    );
  }

  if (layout === 'featured_left_strip') {
    const [hero, ...rest] = tiles;
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
        <Link to={hero.link} className={`${tileClass} lg:col-span-2 aspect-[16/10] lg:aspect-auto lg:min-h-[420px]`}>
          <TileMedia src={hero.url} alt={hero.categoryName || `${collectionTitle} 1`} />
        </Link>
        <div className="grid grid-cols-3 lg:grid-cols-1 lg:grid-rows-3 gap-3 lg:gap-4">
          {rest.slice(0, 3).map((img, idx) => (
            <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[4/3] lg:aspect-auto`}>
              <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 2}`} />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (layout === 'featured_top_strip') {
    const [top, ...rest] = tiles;
    return (
      <div className="space-y-4 sm:space-y-5">
        <Link to={top.link} className={`${tileClass} aspect-[21/9]`}>
          <TileMedia src={top.url} alt={top.categoryName || `${collectionTitle} 1`} />
        </Link>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          {rest.slice(0, 3).map((img, idx) => (
            <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[4/3]`}>
              <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 2}`} />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (layout === 'staggered_masonry') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 pb-4">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className={`${tileClass} aspect-[4/3] ${idx % 2 === 1 ? 'lg:translate-y-5' : ''}`}
          >
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'polaroid_frames') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className="group rounded-2xl border border-stone-200/80 bg-white p-2.5 sm:p-3 shadow-xs hover:shadow-md transition-all duration-300"
          >
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-stone-100">
              <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            </div>
            <div className="pt-2.5 pb-1 text-center">
              <span className="text-xs sm:text-sm font-medium text-stone-800 tracking-wide">
                {img.categoryName || collectionTitle || `Collection ${idx + 1}`}
              </span>
            </div>
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'magazine_lookbook') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[4/3]`}>
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            <div className="absolute inset-0 z-20 flex items-end justify-center p-3">
              <span className="px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-semibold uppercase tracking-wider text-stone-900 shadow-sm">
                {img.categoryName || 'Explore'}
              </span>
            </div>
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'horizontal_filmstrip') {
    return (
      <div className="flex gap-4 sm:gap-5 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar">
        {tiles.map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className={`${tileClass} w-[76%] sm:w-[46%] lg:w-[32%] shrink-0 snap-center aspect-[4/3]`}
          >
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'panoramic_stack') {
    return (
      <div className="space-y-4 sm:space-y-5">
        {tiles.map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className={`${tileClass} aspect-[21/7]`}>
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
          </Link>
        ))}
      </div>
    );
  }

  if (layout === 'leaf_petal') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link
            key={`${idPrefix}-${idx}`}
            to={img.link}
            className="group relative block aspect-[4/3] overflow-hidden rounded-tl-[48px] rounded-br-[48px] rounded-tr-xl rounded-bl-xl bg-stone-100 shadow-2xs hover:shadow-md transition-all duration-300"
          >
            <TileMedia src={img.url} alt={img.categoryName || `${collectionTitle} ${idx + 1}`} />
            {img.categoryName && (
              <div className="absolute inset-x-0 bottom-0 z-20 p-3 bg-gradient-to-t from-black/60 via-black/15 to-transparent">
                <span className="text-xs sm:text-sm font-medium tracking-wide text-white">{img.categoryName}</span>
              </div>
            )}
          </Link>
        ))}
      </div>
    );
  }

  // Default: 'bento_collage'
  const [image1, image2, image3, image4] = tiles;
  if (!image1 || !image2 || !image3 || !image4) return null;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 lg:aspect-[2/1]">
      <div className="grid grid-cols-2 grid-rows-[1fr_auto] gap-4 lg:gap-5 h-full">
        <Link to={image1.link} className={`${tileClass} aspect-square`}>
          <TileMedia src={image1.url} alt={image1.categoryName || `${collectionTitle} 1`} cover />
        </Link>
        <Link to={image2.link} className={`${tileClass} aspect-square`}>
          <TileMedia src={image2.url} alt={image2.categoryName || `${collectionTitle} 2`} cover />
        </Link>
        <Link to={image3.link} className={`${tileClass} col-span-2 aspect-[2/1]`}>
          <TileMedia src={image3.url} alt={image3.categoryName || `${collectionTitle} 3`} cover />
        </Link>
      </div>
      <Link to={image4.link} className={`${tileClass} aspect-[2/1] lg:aspect-auto lg:h-full`}>
        <TileMedia src={image4.url} alt={image4.categoryName || `${collectionTitle} 4`} cover />
      </Link>
    </div>
  );
}

CollectionBannerLayout.propTypes = {
  layout: PropTypes.string,
  layoutConfig: PropTypes.object,
  tiles: PropTypes.array,
  collectionTitle: PropTypes.string,
  idPrefix: PropTypes.string,
};
