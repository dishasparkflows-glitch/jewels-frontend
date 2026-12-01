import { useState, useRef, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  HiOutlineDocumentText,
  HiOutlineMinus,
  HiOutlinePlus,
  HiOutlineRefresh,
  HiOutlineExternalLink,
  HiOutlineX,
  HiOutlineArrowsExpand,
  HiOutlineCheckCircle,
} from 'react-icons/hi';

/**
 * Luxury Authenticity & Grading Certificate Viewer Modal with Zoom, Pan, and Rotate
 */
export default function ProductCertificateModal({
  isOpen = false,
  onClose,
  certificateUrl = '',
  product = {},
}) {
  const [isCertFullscreen, setIsCertFullscreen] = useState(false);
  const [certZoom, setCertZoom] = useState(1);
  const [certPan, setCertPan] = useState({ x: 0, y: 0 });
  const [certRotation, setCertRotation] = useState(0);
  const [isCertDragging, setIsCertDragging] = useState(false);
  const [certDragStart, setCertDragStart] = useState({ x: 0, y: 0 });
  const certCanvasRef = useRef(null);

  // Reset zoom & pan when opened; allow Escape key to close
  useEffect(() => {
    if (!isOpen) return;
    setCertZoom(1);
    setCertPan({ x: 0, y: 0 });
    setCertRotation(0);
    setIsCertFullscreen(false);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !certificateUrl) return null;

  const isCertPdf = /\.pdf(?:[?#]|$)/i.test(certificateUrl);

  const handleCertZoomIn = () => setCertZoom((prev) => Math.min(prev + 0.25, 4));
  const handleCertZoomOut = () =>
    setCertZoom((prev) => {
      const next = Math.max(prev - 0.25, 0.5);
      if (next <= 1) setCertPan({ x: 0, y: 0 });
      return next;
    });
  const handleCertReset = () => {
    setCertZoom(1);
    setCertPan({ x: 0, y: 0 });
    setCertRotation(0);
  };
  const handleCertRotate = () => setCertRotation((prev) => (prev + 90) % 360);

  const handleCertMouseDown = (e) => {
    if (certZoom <= 1 || isCertPdf) return;
    setIsCertDragging(true);
    setCertDragStart({ x: e.clientX - certPan.x, y: e.clientY - certPan.y });
  };

  const handleCertMouseMove = (e) => {
    if (!isCertDragging || certZoom <= 1 || isCertPdf) return;
    setCertPan({
      x: e.clientX - certDragStart.x,
      y: e.clientY - certDragStart.y,
    });
  };

  const handleCertMouseUp = () => setIsCertDragging(false);

  const handleCertDoubleClick = () => {
    if (isCertPdf) return;
    if (certZoom > 1) {
      handleCertReset();
    } else {
      setCertZoom(2);
    }
  };

  const handleCanvasWheel = (e) => {
    if (isCertPdf) return;
    e.preventDefault();
    e.stopPropagation();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    setCertZoom((prev) => {
      const next = Math.max(0.5, Math.min(4, Number((prev + delta).toFixed(2))));
      if (next <= 1) setCertPan({ x: 0, y: 0 });
      return next;
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-stone-950/60 backdrop-blur-sm animate-fadeIn overscroll-contain"
      onClick={onClose}
      onWheel={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div
        className={`relative bg-white text-stone-900 shadow-2xl flex flex-col overflow-hidden transition-all duration-300 border border-stone-200/80 ${
          isCertFullscreen
            ? 'w-full h-full !rounded-none'
            : 'w-full max-w-4xl lg:max-w-5xl h-[88vh] max-h-[820px] !rounded-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Toolbar */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-stone-200/80 bg-white shrink-0">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div
              style={{
                backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8c6536) 10%, #ffffff)',
                borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8c6536) 25%, #ffffff)',
                color: 'var(--btn-primary-bg, #8c6536)',
              }}
              className="w-9 h-9 !rounded-xl border flex items-center justify-center shrink-0"
            >
              <HiOutlineDocumentText className="w-4.5 h-4.5" />
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-stone-900 tracking-tight truncate font-serif">
              Authenticity &amp; Grading Certificate
            </h3>
          </div>

          {/* Toolbar Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            {!isCertPdf && (
              <div className="inline-flex items-center gap-0.5 bg-stone-100/90 border border-stone-200/80 !rounded-xl p-1">
                <button
                  type="button"
                  onClick={handleCertZoomOut}
                  className="p-1.5 !rounded-lg text-stone-600 hover:text-stone-900 hover:bg-white hover:shadow-2xs transition-all cursor-pointer"
                  title="Zoom Out (−)"
                  aria-label="Zoom Out"
                >
                  <HiOutlineMinus className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleCertReset}
                  className="px-2 py-1 text-[11px] font-semibold font-mono !rounded-lg hover:bg-white text-stone-700 transition-all min-w-[46px] text-center cursor-pointer"
                  title="Click to reset zoom (100%)"
                >
                  {Math.round(certZoom * 100)}%
                </button>

                <button
                  type="button"
                  onClick={handleCertZoomIn}
                  className="p-1.5 !rounded-lg text-stone-600 hover:text-stone-900 hover:bg-white hover:shadow-2xs transition-all cursor-pointer"
                  title="Zoom In (+)"
                  aria-label="Zoom In"
                >
                  <HiOutlinePlus className="w-3.5 h-3.5" />
                </button>

                <div className="h-4 w-px bg-stone-200 mx-0.5" />

                <button
                  type="button"
                  onClick={handleCertRotate}
                  className="p-1.5 !rounded-lg text-stone-600 hover:text-stone-900 hover:bg-white hover:shadow-2xs transition-all cursor-pointer"
                  title="Rotate 90°"
                  aria-label="Rotate 90 degrees"
                >
                  <HiOutlineRefresh className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsCertFullscreen((prev) => !prev)}
              className="hidden sm:inline-flex p-2 !rounded-xl border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-50 transition-colors cursor-pointer"
              title={isCertFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              aria-label={isCertFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              <HiOutlineArrowsExpand className="w-4 h-4" />
            </button>

            <a
              href={certificateUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                backgroundColor: 'var(--btn-primary-bg, #8c6536)',
                color: 'var(--btn-primary-text, #ffffff)',
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 hover:opacity-90 text-xs font-semibold !rounded-xl shadow-xs transition-opacity"
              title="Open Original Document"
            >
              <span className="hidden xs:inline sm:inline">Open Original</span>
              <HiOutlineExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={onClose}
              className="p-2 !rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              aria-label="Close certificate modal"
            >
              <HiOutlineX className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Document Stage / Canvas */}
        <div
          ref={certCanvasRef}
          onWheel={handleCanvasWheel}
          className={`flex-1 relative overflow-hidden bg-stone-100/75 flex items-center justify-center p-4 sm:p-8 select-none overscroll-contain ${
            certZoom > 1 ? (isCertDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
          }`}
          onMouseDown={handleCertMouseDown}
          onMouseMove={handleCertMouseMove}
          onMouseUp={handleCertMouseUp}
          onMouseLeave={handleCertMouseUp}
          onDoubleClick={handleCertDoubleClick}
        >
          {isCertPdf ? (
            <iframe
              src={certificateUrl}
              title="Certificate PDF Preview"
              className="w-full h-full !rounded-xl border border-stone-200 shadow-lg bg-white"
            />
          ) : (
            <div
              style={{
                transform: `translate(${certPan.x}px, ${certPan.y}px) scale(${certZoom}) rotate(${certRotation}deg)`,
                transition: isCertDragging ? 'none' : 'transform 0.2s cubic-bezier(0.2, 0, 0.2, 1)',
              }}
              className="max-w-full max-h-full flex items-center justify-center origin-center"
            >
              <img
                src={certificateUrl}
                alt="Jewellery Certificate"
                draggable={false}
                className="max-h-[68vh] sm:max-h-[72vh] max-w-[90vw] sm:max-w-[82vw] object-contain !rounded-xl shadow-lg bg-white ring-1 ring-stone-900/8"
              />
            </div>
          )}
        </div>

        {/* Bottom Footer Info */}
        <div className="px-4 sm:px-6 py-2.5 bg-stone-50/90 border-t border-stone-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-stone-500 shrink-0">
          <span className="flex items-center gap-1.5 font-medium text-stone-700">
            <HiOutlineCheckCircle
              className="w-4 h-4 shrink-0"
              style={{ color: 'var(--btn-primary-bg, #8c6536)' }}
            />
            100% Certified Natural &amp; Lab Grown Diamonds • BIS Hallmarked Gold
          </span>
          <span className="text-stone-400 hidden sm:inline">
            Scroll to zoom • Drag to pan • Double-click to zoom in/out
          </span>
        </div>
      </div>
    </div>
  );
}

ProductCertificateModal.propTypes = {
  isOpen: PropTypes.bool,
  onClose: PropTypes.func,
  certificateUrl: PropTypes.string,
  product: PropTypes.object,
};
