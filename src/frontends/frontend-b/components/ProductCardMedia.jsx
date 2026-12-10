import { getProductCardMedia } from '../../../shared/utils/media';

/**
 * Shared product card media viewport showing primary image with hover video/secondary image swap.
 */
export default function ProductCardMedia({ item, title }) {
  const { primaryImage: img, hoverImage: hoverImg, videoUrl } = getProductCardMedia(item);
  const hasHoverMedia = Boolean(videoUrl || hoverImg);

  if (!img && !videoUrl) {
    return (
      <div className="flex h-full items-center justify-center text-xs text-[#8d86aa]">
        No Image
      </div>
    );
  }

  if (!img && videoUrl) {
    return (
      <video
        src={videoUrl}
        autoPlay
        loop
        muted
        playsInline
        className="h-full w-full object-contain bg-white pointer-events-none"
      />
    );
  }

  return (
    <div className="h-full w-full bg-white flex items-center justify-center">
      <img
        src={img}
        alt={title}
        className={`h-full w-full object-contain transition duration-500 ${
          hasHoverMedia ? 'group-hover:opacity-0' : 'group-hover:scale-105'
        }`}
      />
      {videoUrl ? (
        <video
          src={videoUrl}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-contain bg-white opacity-0 group-hover:opacity-100 transition duration-500 pointer-events-none"
        />
      ) : (
        hoverImg && (
          <img
            src={hoverImg}
            alt={title}
            className="absolute inset-0 h-full w-full object-contain bg-white opacity-0 group-hover:opacity-100 group-hover:scale-105 transition duration-500"
          />
        )
      )}
    </div>
  );
}
