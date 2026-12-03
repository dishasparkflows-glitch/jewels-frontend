import PropTypes from 'prop-types';
import { HiOutlineX } from 'react-icons/hi';

/**
 * Sample Authenticity Certificate preview modal.
 */
export default function ProductCertificateModal({ isOpen = false, onClose, certificateUrl = '' }) {
  if (!isOpen || !certificateUrl) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-w-2xl rounded-2xl bg-white p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close certificate preview"
          className="absolute right-3 top-3 rounded-full bg-stone-100 p-1.5 text-[#241b52] cursor-pointer"
        >
          <HiOutlineX className="h-5 w-5" />
        </button>
        <img
          src={certificateUrl}
          alt="Authenticity Certificate"
          className="max-h-[80vh] w-full object-contain rounded-xl"
        />
      </div>
    </div>
  );
}

ProductCertificateModal.propTypes = {
  isOpen: PropTypes.bool,
  onClose: PropTypes.func,
  certificateUrl: PropTypes.string,
};
