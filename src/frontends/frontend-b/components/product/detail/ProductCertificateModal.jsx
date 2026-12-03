import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  HiOutlineArrowsExpand,
  HiOutlineCheckCircle,
  HiOutlineDocumentText,
  HiOutlineExternalLink,
  HiOutlineMinus,
  HiOutlinePlus,
  HiOutlineRefresh,
  HiOutlineX,
} from 'react-icons/hi';

/**
 * Authenticity & Grading Certificate Viewer Modal with zoom, pan, rotate, fullscreen, and PDF support.
 */
export default function ProductCertificateModal({
  isOpen = false,
  onClose,
  certificateUrl = '',
}) {
  const [isCertFullscreen, setIsCertFullscreen] = useState(false);
  const [certZoom, setCertZoom] = useState(1);
  const [certPan, setCertPan] = useState({ x: 0, y: 0 });
  const [certRotation, setCertRotation] = useState(0);
  const [isCertDragging, setIsCertDragging] = useState(false);
  const [certDragStart, setCertDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!isOpen) return undefined;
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
      aria-label="Authenticity and Grading Certificate"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-[#140e33]/65 backdrop-blur-sm overscroll-contain"
      onClick={onClose}
      onWheel={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div
        className={`relative bg-white text-[#241b52] shadow-2xl flex flex-col overflow-hidden transition-all duration-300 border border-[#eceaf6] ${
          isCertFullscreen
            ? 'w-full h-full rounded-none'
            : 'w-full max-w-4xl lg:max-w-5xl h-[88vh] max-h-[820px] rounded-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Toolbar */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#eceaf6] bg-white shrink-0">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div className="w-9 h-9 rounded-xl border border-[#e3dff4] bg-[#faf9ff] text-[#6f57d2] flex items-center justify-center shrink-0">
              <HiOutlineDocumentText className="w-5 h-5" />
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-[#241b52] tracking-tight truncate">
              Authenticity &amp; Grading Certificate
            </h3>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            {!isCertPdf && (
              <div className="inline-flex items-center gap-0.5 bg-[#f7f5ff] border border-[#e7e4f4] rounded-xl p-1">
                <button
                  type="button"
                  onClick={handleCertZoomOut}
                  className="p-1.5 rounded-lg text-[#5a527a] hover:text-[#241b52] hover:bg-white transition-all cursor-pointer"
                  title="Zoom Out (-)"
                  aria-label="Zoom Out"
                >
                  <HiOutlineMinus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleCertReset}
                  className="px-2 py-1 text-[11px] font-semibold font-mono rounded-lg hover:bg-white text-[#241b52] transition-all min-w-[46px] text-center cursor-pointer"
                  title="Click to reset zoom (100%)"
                >
                  {Math.round(certZoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={handleCertZoomIn}
                  className="p-1.5 rounded-lg text-[#5a527a] hover:text-[#241b52] hover:bg-white transition-all cursor-pointer"
                  title="Zoom In (+)"
                  aria-label="Zoom In"
                >
                  <HiOutlinePlus className="w-3.5 h-3.5" />
                </button>
                <div className="h-4 w-px bg-[#dcd7f3] mx-0.5" />
                <button
                  type="button"
                  onClick={handleCertRotate}
                  className="p-1.5 rounded-lg text-[#5a527a] hover:text-[#241b52] hover:bg-white transition-all cursor-pointer"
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
              className="hidden sm:inline-flex p-2 rounded-xl border border-[#e3dff4] text-[#5a527a] hover:text-[#241b52] hover:bg-[#faf9ff] transition-colors cursor-pointer"
              title={isCertFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              aria-label={isCertFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              <HiOutlineArrowsExpand className="w-4 h-4" />
            </button>

            <a
              href={certificateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#241b52] hover:bg-[#34286e] text-white text-xs font-semibold rounded-xl shadow-xs transition-colors"
              title="Open Original Document"
            >
              <span className="hidden sm:inline">Open Original</span>
              <HiOutlineExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[#7e75a3] hover:text-[#241b52] hover:bg-[#f4f2ff] transition-colors cursor-pointer"
              aria-label="Close certificate modal"
            >
              <HiOutlineX className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Document Stage / Canvas */}
        <div
          onWheel={handleCanvasWheel}
          className={`flex-1 relative overflow-hidden bg-[#f7f6fc] flex items-center justify-center p-4 sm:p-8 select-none overscroll-contain ${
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
              className="w-full h-full rounded-xl border border-[#eceaf6] shadow-lg bg-white"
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
                className="max-h-[68vh] sm:max-h-[72vh] max-w-[90vw] sm:max-w-[82vw] object-contain rounded-xl shadow-lg bg-white ring-1 ring-[#241b52]/10"
              />
            </div>
          )}
        </div>

        {/* Bottom Footer Info */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#faf9ff] border-t border-[#eceaf6] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#6d658f] shrink-0">
          <span className="flex items-center gap-1.5 font-medium text-[#241b52]">
            <HiOutlineCheckCircle className="w-4 h-4 shrink-0 text-[#6f57d2]" />
            100% Certified Natural &amp; Lab Grown Diamonds • BIS Hallmarked Gold
          </span>
          <span className="text-[#8b84a8] hidden sm:inline">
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
};
