import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { getMediaUrl } from '../../frontends/frontend-a/utils/imageUrl';

const OCTAGON_CLIP = 'polygon(14% 0%, 86% 0%, 100% 14%, 100% 86%, 86% 100%, 14% 100%, 0% 86%, 0% 14%)';
const HEXAGON_CLIP = 'polygon(50% 0%, 96% 24%, 96% 76%, 50% 100%, 4% 76%, 4% 24%)';
const DIAMOND_CLIP = 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)';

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
  tiles = [],
  collectionTitle = '',
  idPrefix = 'col',
}) {
  if (!Array.isArray(tiles) || tiles.length === 0) return null;

  const tileClass =
    'group relative block overflow-hidden rounded-2xl sm:rounded-[22px] bg-stone-100 shadow-2xs hover:shadow-md transition-shadow duration-300';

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

  if (layout === 'diamond_tiles' || layout === 'octagon_facets' || layout === 'hexagon_facets') {
    const clip = layout === 'diamond_tiles' ? DIAMOND_CLIP : layout === 'octagon_facets' ? OCTAGON_CLIP : HEXAGON_CLIP;
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tiles.slice(0, 4).map((img, idx) => (
          <Link key={`${idPrefix}-${idx}`} to={img.link} className="group flex flex-col items-center text-center">
            <div className="w-full aspect-square overflow-hidden bg-stone-100 shadow-xs group-hover:shadow-md transition-all duration-300" style={{ clipPath: clip }}>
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
  tiles: PropTypes.array,
  collectionTitle: PropTypes.string,
  idPrefix: PropTypes.string,
};
