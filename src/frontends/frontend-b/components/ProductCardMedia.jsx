import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { getProductCardMedia } from '../../../shared/utils/media';
import { getMediaUrl } from '../../frontend-a/utils/imageUrl';

/**
 * Shared product card media viewport showing primary image with hover video/secondary image swap.
 */
export default function ProductCardMedia({ item, title }) {
  const { primaryImage, hoverImage, videoUrl } = getProductCardMedia(item);
  const img = getMediaUrl(primaryImage);
  const hoverImg = getMediaUrl(hoverImage);
  const resolvedVideoUrl = getMediaUrl(videoUrl);

  const [primaryFailed, setPrimaryFailed] = useState(false);
  const [hoverImgReady, setHoverImgReady] = useState(false);
  const [hoverImgFailed, setHoverImgFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setPrimaryFailed(false);
    setHoverImgReady(false);
    setHoverImgFailed(false);
    setVideoReady(false);
    setVideoFailed(false);
  }, [img, hoverImg, resolvedVideoUrl]);

  const activeVideo = Boolean(resolvedVideoUrl && !videoFailed);
  const showVideoOverlay = activeVideo && videoReady;
  const activeHoverImg = Boolean(hoverImg && !hoverImgFailed && hoverImg !== img);
  const showHoverImgOverlay = !showVideoOverlay && activeHoverImg && hoverImgReady;
  const hasReadyHoverMedia = showVideoOverlay || showHoverImgOverlay;

  if ((!img || primaryFailed) && (!resolvedVideoUrl || videoFailed)) {
    return (
      <div className="flex h-full items-center justify-center text-xs text-[#8d86aa]">
        No Image
      </div>
    );
  }

  if ((!img || primaryFailed) && activeVideo) {
    return (
      <video
        src={resolvedVideoUrl}
        autoPlay
        loop
        muted
        playsInline
        onError={() => setVideoFailed(true)}
        className="h-full w-full object-contain bg-white pointer-events-none"
      />
    );
  }

  return (
    <div className="relative h-full w-full bg-white flex items-center justify-center">
      <img
        src={img}
        alt={title}
        onError={() => setPrimaryFailed(true)}
        className={`h-full w-full object-contain transition duration-500 ${
          hasReadyHoverMedia ? 'group-hover:opacity-0' : 'group-hover:scale-105'
        }`}
      />
      {activeVideo && (
        <video
          src={resolvedVideoUrl}
          autoPlay
          loop
          muted
          playsInline
          onLoadedData={(e) => {
            if (e.currentTarget.readyState >= 2) {
              setVideoReady(true);
            }
          }}
          onCanPlay={() => setVideoReady(true)}
          onError={() => setVideoFailed(true)}
          className={`absolute inset-0 h-full w-full object-contain bg-white opacity-0 transition duration-500 pointer-events-none ${
            showVideoOverlay ? 'group-hover:opacity-100' : ''
          }`}
        />
      )}
      {activeHoverImg && (
        <img
          src={hoverImg}
          alt={title}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth > 0) {
              setHoverImgReady(true);
            }
          }}
          onError={() => setHoverImgFailed(true)}
          className={`absolute inset-0 h-full w-full object-contain bg-white opacity-0 transition duration-500 pointer-events-none ${
            showHoverImgOverlay ? 'group-hover:opacity-100 group-hover:scale-105' : ''
          }`}
        />
      )}
    </div>
  );
}

ProductCardMedia.propTypes = {
  item: PropTypes.object,
  title: PropTypes.string,
};
