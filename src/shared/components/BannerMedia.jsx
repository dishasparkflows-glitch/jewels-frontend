import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { isVideoUrl } from '../utils/media';

/**
 * Shared storefront media renderer that cleanly displays either an auto-playing
 * muted video or a standard image for banners, tiles, and category cards.
 */
export default function BannerMedia({
  src,
  alt = '',
  className = '',
  style,
  loading,
  draggable,
  hideOnError = false,
}) {
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [src]);

  if (!src || (hideOnError && broken)) return null;

  if (isVideoUrl(src)) {
    return (
      <video
        src={src}
        autoPlay
        muted
        loop
        playsInline
        draggable={draggable}
        onError={() => setBroken(true)}
        className={className}
        style={style}
        aria-label={alt || 'Banner video'}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      draggable={draggable}
      onError={() => setBroken(true)}
      className={className}
      style={style}
    />
  );
}

BannerMedia.propTypes = {
  src: PropTypes.string,
  alt: PropTypes.string,
  className: PropTypes.string,
  style: PropTypes.object,
  loading: PropTypes.string,
  draggable: PropTypes.bool,
  hideOnError: PropTypes.bool,
};
