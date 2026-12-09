import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const VIDEO_SOURCES = {
  desktop: {
    src: 'https://www.ourosjewels.com/cdn/shop/videos/c/vp/459f70c2047643b791a92c1fb5d4524f/459f70c2047643b791a92c1fb5d4524f.HD-720p-1.6Mbps-96301194.mp4?v=0',
    poster:
      'https://www.ourosjewels.com/cdn/shop/files/preview_images/459f70c2047643b791a92c1fb5d4524f.thumbnail.0000000000.jpg?v=1791027111&width=1920',
  },
  tablet: {
    src: 'https://www.ourosjewels.com/cdn/shop/videos/c/vp/5a27de68772849cabebb9716fd70cb79/5a27de68772849cabebb9716fd70cb79.SD-480p-0.9Mbps-96301193.mp4?v=0',
    poster:
      'https://www.ourosjewels.com/cdn/shop/files/preview_images/5a27de68772849cabebb9716fd70cb79.thumbnail.0000000000.jpg?v=1791027081&width=1400',
  },
  mobile: {
    src: 'https://www.ourosjewels.com/cdn/shop/videos/c/vp/61b5833131d84ca9a987614c6706c02f/61b5833131d84ca9a987614c6706c02f.SD-480p-0.9Mbps-96301192.mp4?v=0',
    poster:
      'https://www.ourosjewels.com/cdn/shop/files/preview_images/61b5833131d84ca9a987614c6706c02f.thumbnail.0000000000.jpg?v=1791027073&width=900',
  },
};

export default function OurosCustomAtelier() {
  const [textHidden, setTextHidden] = useState(false);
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
    const timer = window.setTimeout(() => {
      setTextHidden(true);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, []);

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

  return (
    <>
      <section className="bg-white w-full max-w-[1800px] mx-auto px-0 lg:px-[60px] pb-[27px] md:pb-[36px] lg:py-[70px]">
        {/* Video Hero Frame */}
        <div
          className="relative w-full aspect-[11/9] sm:aspect-[16/7] min-h-[260px] sm:min-h-[320px] lg:min-h-[540px] max-h-[90vh] overflow-hidden flex bg-black"
          onMouseEnter={() => setTextHidden(false)}
          onMouseLeave={() => setTextHidden(true)}
        >
          {/* Responsive Video */}
          <div className="absolute inset-0">
            <video
              className="hidden lg:block w-full h-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-label="Designed by You, Crafted by Ouros"
              poster={VIDEO_SOURCES.desktop.poster}
            >
              <source src={VIDEO_SOURCES.desktop.src} type="video/mp4" />
            </video>
            <video
              className="hidden sm:block lg:hidden w-full h-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-label="Designed by You, Crafted by Ouros"
              poster={VIDEO_SOURCES.tablet.poster}
            >
              <source src={VIDEO_SOURCES.tablet.src} type="video/mp4" />
            </video>
            <video
              className="block sm:hidden w-full h-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-label="Designed by You, Crafted by Ouros"
              poster={VIDEO_SOURCES.mobile.poster}
            >
              <source src={VIDEO_SOURCES.mobile.src} type="video/mp4" />
            </video>
          </div>

          {/* Scrim */}
          <div className="pointer-events-none absolute inset-0 bg-black/20" />

          {/* Center Overlay Copy */}
          <div
            className={`relative z-10 w-full max-w-[920px] m-auto px-6 flex flex-col items-center text-center gap-3 sm:gap-4 transition-all duration-600 ${
              textHidden
                ? 'sm:opacity-0 sm:invisible sm:pointer-events-none'
                : 'opacity-100 visible'
            }`}
          >
            <h2 className="fc-tenor text-[24px] sm:text-[34px] lg:text-[40px] font-normal uppercase tracking-[0.02em] leading-[1.2] text-white">
              Designed by You, Crafted by Ouros
            </h2>
            <p className="text-[14px] sm:text-[18px] tracking-[0.01em] text-white/95 font-normal">
              Expert craftsmanship meets your unique vision
            </p>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="hidden sm:inline-block relative overflow-hidden bg-white text-[#2C2C54] font-medium text-[16px] tracking-[0.5px] px-[25px] py-[18px] mt-1 transition-colors duration-300 hover:text-white before:content-[''] before:absolute before:inset-0 before:bg-[#2C2C54] before:-translate-x-full before:transition-transform before:duration-400 hover:before:translate-x-0 z-10 before:-z-10 cursor-pointer"
            >
              <span>Start Customization</span>
            </button>
          </div>

          {/* Bottom-Right Corner Button (appears when center text fades after 4s) */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`hidden sm:inline-block absolute right-[24px] bottom-[24px] z-20 overflow-hidden bg-white text-[#2C2C54] font-medium text-[16px] tracking-[0.5px] px-[25px] py-[18px] transition-all duration-600 hover:text-white before:content-[''] before:absolute before:inset-0 before:bg-[#2C2C54] before:-translate-x-full before:transition-transform before:duration-400 hover:before:translate-x-0 before:-z-10 cursor-pointer ${
              textHidden
                ? 'opacity-100 visible'
                : 'opacity-0 invisible pointer-events-none'
            }`}
          >
            Start Customization
          </button>
        </div>

        {/* Mobile Outside CTA */}
        <div className="sm:hidden flex justify-center mt-4 px-4">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="bg-[#2C2C54] text-white text-[14px] font-medium tracking-[0.5px] px-7 py-3.5 cursor-pointer"
          >
            Start Customization
          </button>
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
