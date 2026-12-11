import { useEffect, useState } from 'react';
import VirtualAppointmentModal from '../VirtualAppointmentModal';

const BOUTIQUE_SLIDES = [
  {
    id: 'new-york',
    title: 'NEW YORK',
    baseImg:
      'https://www.ourosjewels.com/cdn/shop/files/NewYork_Location.webp?v=1791021934&width=1600',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/NewYork_Hover_Image.webp?v=1791021939&width=1600',
    mapUrl: 'https://share.google/I0Xq5P3HUpedc5nuo',
    hideLocation: false,
  },
  {
    id: 'london',
    title: 'LONDON',
    baseImg:
      'https://www.ourosjewels.com/cdn/shop/files/London_Location.webp?v=1791021972&width=1600',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/London_Hover_Image.webp?v=1791021971&width=1600',
    mapUrl:
      'https://www.google.com/search?q=Ouros+Jewels+London',
    hideLocation: false,
  },
  {
    id: 'dubai',
    title: 'DUBAI',
    baseImg:
      'https://www.ourosjewels.com/cdn/shop/files/Dubai_Location.webp?v=1791021999&width=1600',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Dubai_Hover_Image_1c22a366-ecbf-44ff-8542-a874f4599175.webp?v=1791021998&width=1600',
    mapUrl: 'https://share.google/dBdwnf2d17NYF4ibv',
    hideLocation: false,
  },
  {
    id: 'virtual',
    title: 'VIRTUAL APPOINTMENT',
    baseImg:
      'https://www.ourosjewels.com/cdn/shop/files/Video_Call_Image.webp?v=1791030583&width=1600',
    hoverImg: '',
    mapUrl: '',
    hideLocation: true,
  },
];

export default function OurosBoutiqueStage() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [appointmentOpen, setAppointmentOpen] = useState(false);

  const count = BOUTIQUE_SLIDES.length;
  const activeSlide = BOUTIQUE_SLIDES[activeIdx % count];

  useEffect(() => {
    if (paused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % count);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  const goPrev = () => setActiveIdx((prev) => (prev - 1 + count) % count);
  const goNext = () => setActiveIdx((prev) => (prev + 1) % count);

  return (
    <section
      className="bg-white text-[#221f36]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:min-h-[88vh] pt-[70px] sm:pt-[84px] md:pt-[130px] lg:pt-[60px] px-0 md:px-[20px] lg:px-[60px] overflow-hidden items-stretch">
        {/* LEFT: Boutique Stage */}
        <div className="relative w-full aspect-[1/1.05] lg:aspect-auto lg:min-h-[600px] overflow-visible">
          {BOUTIQUE_SLIDES.map((slide, idx) => {
            const isActive = idx === activeIdx;
            const mediaContent = (
              <>
                <img
                  src={slide.baseImg}
                  alt={slide.title}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-600 ${
                    slide.hoverImg ? 'group-hover:opacity-0' : ''
                  }`}
                />
                {slide.hoverImg && (
                  <img
                    src={slide.hoverImg}
                    alt={slide.title}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-600 group-hover:opacity-100"
                  />
                )}
              </>
            );

            return (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-900 ${
                  isActive ? 'opacity-100 z-[2]' : 'opacity-0 z-[1] pointer-events-none'
                }`}
              >
                {slide.mapUrl ? (
                  <a
                    href={slide.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={slide.title}
                    className="group block relative w-full h-full overflow-hidden"
                  >
                    {mediaContent}
                  </a>
                ) : (
                  <div className="group block relative w-full h-full overflow-hidden">
                    {mediaContent}
                  </div>
                )}
              </div>
            );
          })}

          {/* Straddling City Label */}
          <h2
            aria-live="polite"
            className="fc-tenor pointer-events-none absolute -top-[48px] sm:-top-[58px] md:-top-[85px] lg:top-[8%] left-1/2 md:left-[calc(100%+20px)] lg:left-[96%] -translate-x-1/2 z-[4] max-w-[94vw] md:max-w-none truncate md:overflow-visible text-[21px] sm:text-[36px] lg:text-[54px] xl:text-[64px] font-medium text-[#2C2C45] whitespace-nowrap px-3.5 uppercase"
          >
            {activeSlide.title}
          </h2>

          {/* Dot Indicators */}
          <div className="absolute bottom-[20px] left-[24px] lg:bottom-[26px] lg:left-[32px] z-[6] flex gap-2">
            {BOUTIQUE_SLIDES.map((s, idx) => {
              const on = idx === activeIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={s.title}
                  className={`h-[2px] border-0 p-0 cursor-pointer transition-all duration-400 ${
                    on ? 'w-[36px] bg-[#1b1830]' : 'w-[22px] bg-[#221f36]/25'
                  }`}
                />
              );
            })}
          </div>

          {/* Mobile Arrows */}
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous boutique"
            className="md:hidden absolute left-2.5 top-1/2 -translate-y-1/2 z-[6] flex h-8 w-8 items-center justify-center rounded-full bg-[#1f1f3d]/85 text-white cursor-pointer"
          >
            <svg width="7" height="15" viewBox="0 0 7 15" fill="none">
              <path
                d="M6.15039 0.75L0.750391 7.05L6.15039 13.35"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next boutique"
            className="md:hidden absolute right-2.5 top-1/2 -translate-y-1/2 z-[6] flex h-8 w-8 items-center justify-center rounded-full bg-[#1f1f3d]/85 text-white cursor-pointer"
          >
            <svg width="7" height="15" viewBox="0 0 7 15" fill="none">
              <path
                d="M0.75 0.75L6.15 7.05L0.75 13.35"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* RIGHT: Content Panel */}
        <div className="flex items-center justify-center text-center bg-white px-5 pt-7 pb-6 md:px-4 lg:px-[8%] lg:py-[12%]">
          <div className="w-full max-w-[460px] lg:max-w-[540px]">
            <h2 className="fc-tenor text-[22px] sm:text-[26px] xl:text-[30px] font-normal tracking-[0.02em] text-[#2C2C45] mb-4 lg:mb-[22px]">
              Visit Our Boutique
            </h2>
            <p className="text-[14px] lg:text-[15px] xl:text-[17px] leading-[1.6] text-[#0A0A0A] mb-2.5">
              Explore our boutique to discover handcrafted diamond jewelry and experience the artistry behind every creation.
            </p>
            <p className="text-[12px] lg:text-[13px] font-medium md:font-normal text-[#0A0A0A] mb-5 lg:mb-7">
              Book your one-on-one consultation!
            </p>

            <div className="flex flex-wrap sm:flex-nowrap md:flex-col lg:flex-row items-center justify-center gap-3 lg:gap-6">
              {!activeSlide.hideLocation && activeSlide.mapUrl && (
                <a
                  href={activeSlide.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative overflow-hidden inline-flex items-center justify-center flex-1 md:flex-none px-4 sm:px-[35px] py-[12px] lg:py-[11px] text-[12px] lg:text-[13px] font-medium uppercase tracking-[0.5px] text-[#333333] bg-transparent border border-[#2C2C54] whitespace-nowrap transition-colors duration-400 hover:text-white before:content-[''] before:absolute before:inset-0 before:bg-[#2C2C54] before:-translate-x-full before:transition-transform before:duration-400 hover:before:translate-x-0 z-10 before:-z-10"
                >
                  Show Directions
                </a>
              )}

              <button
                type="button"
                onClick={() => setAppointmentOpen(true)}
                className="relative overflow-hidden inline-flex items-center justify-center flex-1 md:flex-none px-4 sm:px-[35px] py-[12px] lg:py-[11px] text-[12px] lg:text-[13px] font-medium uppercase tracking-[0.5px] text-[#333333] bg-white border border-[#2C2C54] whitespace-nowrap transition-colors duration-400 hover:text-white before:content-[''] before:absolute before:inset-0 before:bg-[#2C2C54] before:-translate-x-full before:transition-transform before:duration-400 hover:before:translate-x-0 z-10 before:-z-10 cursor-pointer"
              >
                Book Appointment
              </button>
            </div>
          </div>
        </div>
      </div>

      <VirtualAppointmentModal
        isOpen={appointmentOpen}
        onClose={() => setAppointmentOpen(false)}
      />
    </section>
  );
}
