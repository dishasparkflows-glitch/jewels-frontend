import { useEffect, useRef } from 'react';
import { FaInstagram } from 'react-icons/fa';

function cleanInstagramUrl(url = '') {
  if (!url) return '';
  let cleaned = String(url).trim();
  if (cleaned.startsWith('http://')) {
    cleaned = 'https://' + cleaned.slice(7);
  }
  if (!cleaned.includes('www.instagram.com') && cleaned.includes('instagram.com')) {
    cleaned = cleaned.replace('instagram.com', 'www.instagram.com');
  }
  cleaned = cleaned.split(/[?#]/)[0];
  if (!cleaned.endsWith('/')) {
    cleaned += '/';
  }
  return cleaned;
}

export default function InstagramEmbed({ url, captioned = false }) {
  const containerRef = useRef(null);
  const cleanUrl = cleanInstagramUrl(url);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const observer = new MutationObserver(() => {
      const iframes = containerRef.current?.querySelectorAll('iframe');
      iframes?.forEach((iframe) => {
        const allow = iframe.getAttribute('allow') || '';
        if (!allow.includes('unload')) {
          iframe.setAttribute('allow', allow ? `${allow}; unload` : 'unload');
        }
      });
    });
    observer.observe(containerRef.current, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!cleanUrl) return undefined;

    const processEmbed = () => {
      if (window.instgrm?.Embeds?.process && containerRef.current) {
        window.instgrm.Embeds.process(containerRef.current);
      }
    };

    if (window.instgrm?.Embeds) {
      processEmbed();
      return undefined;
    }

    let script = document.getElementById('instagram-embed-script');
    if (!script) {
      script = document.createElement('script');
      script.id = 'instagram-embed-script';
      script.src = 'https://www.instagram.com/embed.js';
      script.async = true;
      script.defer = true;
      script.onload = processEmbed;
      document.body.appendChild(script);
      return undefined;
    }

    script.addEventListener('load', processEmbed);
    const poll = window.setInterval(() => {
      if (window.instgrm?.Embeds) {
        processEmbed();
        window.clearInterval(poll);
      }
    }, 300);

    return () => {
      script.removeEventListener('load', processEmbed);
      window.clearInterval(poll);
    };
  }, [cleanUrl]);

  if (!cleanUrl) return null;

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <style>{`
        .instagram-media, .instagram-media-rendered {
          margin: 0 !important;
          border-radius: 14px !important;
        }
      `}</style>
      <blockquote
        className="instagram-media"
        data-instgrm-permalink={`${cleanUrl}?utm_source=ig_embed&utm_campaign=loading`}
        data-instgrm-version="14"
        data-instgrm-captioned={captioned ? 'true' : undefined}
        style={{
          background: '#FFFFFF',
          border: '0',
          borderRadius: '14px',
          margin: '0',
          maxWidth: '540px',
          minWidth: '326px',
          padding: '0',
          width: 'calc(100% - 2px)',
        }}
      >
        <a
          href={cleanUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-[420px] flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#eae8ff] via-[#f7f5ff] to-[#dcd8fa] p-6 text-center text-[#241b52] no-underline"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm text-[#6f57d2]">
            <FaInstagram className="h-6 w-6" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-[0.18em]">
            Watch Reel on Instagram
          </span>
        </a>
      </blockquote>
    </div>
  );
}
