import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';
import BannerMedia from '../../../../shared/components/BannerMedia';
import { getMediaUrl } from '../../../frontend-a/utils/imageUrl';

export default function OurosCustomAtelier({ banner = null }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    jewelryType: 'Engagement Ring',
    shape: 'Oval',
    metal: '18K Yellow Gold',
    notes: '',
  });

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Please enter your name and email address.');
      return;
    }
    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setDrawerOpen(false);
      toast.success('Custom Diamond Request submitted! Our experts will reach out shortly.');
      setFormData({
        name: '',
        email: '',
        phone: '',
        jewelryType: 'Engagement Ring',
        shape: 'Oval',
        metal: '18K Yellow Gold',
        notes: '',
      });
    }, 500);
  };

  if (!banner?.image?.url) {
    return null;
  }

  const desktopMediaUrl = getMediaUrl(banner.image.url);
  const mobileMediaUrl = getMediaUrl(banner.mobileImage?.url || banner.image.url);
  const bannerAlt = banner.content?.title || 'Custom Jewellery';

  return (
    <>
      <section className="bg-white w-full max-w-[1800px] mx-auto px-0 lg:px-[60px] pb-[27px] md:pb-[36px] lg:py-[70px]">
        {/* Desktop Customize Banner */}
        <div className="hidden md:block relative w-full">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="block w-full cursor-pointer text-left"
          >
            <BannerMedia
              src={desktopMediaUrl}
              alt={bannerAlt}
              className="w-full h-auto block"
            />
          </button>
        </div>

        {/* Mobile Customize Banner */}
        <div className="md:hidden px-3 sm:px-4">
          <div className="relative w-full rounded-[20px] overflow-hidden border border-[#E8E0D8]/80 shadow-md bg-[#FAF6F0]">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="block w-full cursor-pointer text-left"
            >
              <BannerMedia
                src={mobileMediaUrl}
                alt={bannerAlt}
                className="w-full h-auto object-cover"
              />
            </button>
          </div>
        </div>
      </section>

      {/* Custom Diamond Request Slide-Out Drawer */}
      <div
        className={`fixed inset-0 z-[100000] overflow-hidden transition-[visibility] duration-350 ${
          drawerOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Custom Diamond Request Form"
      >
        <div
          onClick={() => setDrawerOpen(false)}
          className={`absolute inset-0 bg-black/50 transition-opacity duration-350 ${
            drawerOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          className={`absolute top-0 right-0 w-[600px] max-w-full h-full bg-white p-6 overflow-y-auto transition-transform duration-350 ease-out shadow-2xl ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close"
            className="absolute top-4 right-5 w-9 h-9 flex items-center justify-center text-3xl text-black bg-transparent border-0 cursor-pointer hover:opacity-70"
          >
            ×
          </button>

          <h2 className="fc-tenor text-[24px] font-medium text-[#2c2c54] pb-5 mb-5 border-b border-black/20">
            Custom Diamond Request Form
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-black/70 mb-2">
                  Name <span className="text-[#ff4757]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Enter your full name"
                  className="w-full px-4 py-2.5 border border-black/20 rounded-[5px] text-[12px] bg-[#FBFCFD] text-black/80 focus:outline-none focus:border-[#2c2c54]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-black/70 mb-2">
                  Email <span className="text-[#ff4757]">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                  placeholder="Enter your email address"
                  className="w-full px-4 py-2.5 border border-black/20 rounded-[5px] text-[12px] bg-[#FBFCFD] text-black/80 focus:outline-none focus:border-[#2c2c54]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-black/70 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-4 py-2.5 border border-black/20 rounded-[5px] text-[12px] bg-[#FBFCFD] text-black/80 focus:outline-none focus:border-[#2c2c54]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-black/70 mb-2">
                  Jewelry Type
                </label>
                <select
                  value={formData.jewelryType}
                  onChange={(e) => setFormData((p) => ({ ...p, jewelryType: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-black/20 rounded-[5px] text-[12px] bg-[#FBFCFD] text-black/80 focus:outline-none focus:border-[#2c2c54]"
                >
                  <option>Engagement Ring</option>
                  <option>Wedding Band</option>
                  <option>Earrings / Studs</option>
                  <option>Necklace / Pendant</option>
                  <option>Bracelet</option>
                  <option>Loose Diamond</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-black/70 mb-2">
                  Diamond Shape
                </label>
                <select
                  value={formData.shape}
                  onChange={(e) => setFormData((p) => ({ ...p, shape: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-black/20 rounded-[5px] text-[12px] bg-[#FBFCFD] text-black/80 focus:outline-none focus:border-[#2c2c54]"
                >
                  <option>Round</option>
                  <option>Oval</option>
                  <option>Emerald</option>
                  <option>Radiant</option>
                  <option>Cushion</option>
                  <option>Pear</option>
                  <option>Marquise</option>
                  <option>Asscher</option>
                  <option>Princess</option>
                  <option>Old Mine / Antique Cut</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-black/70 mb-2">
                  Metal Type
                </label>
                <select
                  value={formData.metal}
                  onChange={(e) => setFormData((p) => ({ ...p, metal: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-black/20 rounded-[5px] text-[12px] bg-[#FBFCFD] text-black/80 focus:outline-none focus:border-[#2c2c54]"
                >
                  <option>18K Yellow Gold</option>
                  <option>18K White Gold</option>
                  <option>18K Rose Gold</option>
                  <option>14K Yellow Gold</option>
                  <option>14K White Gold</option>
                  <option>950 Platinum</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-black/70 mb-2">
                Custom Design Details &amp; Carat / Budget
              </label>
              <textarea
                rows={4}
                value={formData.notes}
                onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Share your dream ring specs, carat weight, ring size, or inspiration notes..."
                className="w-full px-4 py-2.5 border border-black/20 rounded-[5px] text-[12px] bg-[#FBFCFD] text-black/80 focus:outline-none focus:border-[#2c2c54]"
              />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-[#2c2c54] text-white text-[13px] font-medium uppercase tracking-[1px] py-3.5 px-6 hover:bg-[#1b1830] disabled:opacity-60 transition cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Custom Request'}
              </button>
              <Link
                to="/custom-design"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center justify-center border border-[#2c2c54] text-[#2c2c54] text-[13px] font-medium uppercase tracking-[1px] py-3.5 px-5 hover:bg-[#2c2c54] hover:text-white transition"
              >
                Full Atelier Page
              </Link>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

OurosCustomAtelier.propTypes = {
  banner: PropTypes.object,
};
