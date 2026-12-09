import { useState } from 'react';
import { Link } from 'react-router-dom';

const SIGNATURE_SLIDES = [
  {
    id: 'rose-cut',
    title: 'Rose Cut Collection',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/1310x700_Rose_Cut_Collection.webp?v=1791019151&width=2400',
    to: '/shop?search=rose%20cut',
  },
  {
    id: 'champagne',
    title: 'Champagne Collection',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/1310x700_Desert_Diamonds.webp?v=1791019150&width=2400',
    to: '/shop?search=champagne',
  },
  {
    id: 'curved-ring',
    title: 'Curved Ring Collection',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/1310x700_Curve_Collection_Model.webp?v=1791019151&width=2400',
    to: '/shop?search=curved%20ring',
  },
];

export default function OurosSignatureStage() {
  const [activeIdx, setActiveIdx] = useState(0);

  const count = SIGNATURE_SLIDES.length;
  const activeSlide = SIGNATURE_SLIDES[activeIdx % count];
  const nextSlide = SIGNATURE_SLIDES[(activeIdx + 1) % count];

  const handlePrev = () => setActiveIdx((prev) => (prev - 1 + count) % count);
  const handleNext = () => setActiveIdx((prev) => (prev + 1) % count);

  return (
    <section className="w-full bg-white pt-[20px] pb-[45px] lg:pb-[60px] overflow-hidden">
      {/* Header */}
      <div className="w-full text-center px-5 pt-6 sm:pt-9 pb-7">
        <h2 className="fc-tenor text-[22px] sm:text-[28px] font-normal uppercase tracking-[1px] leading-[1.2] text-[#111]">
          Signature Collection
        </h2>
      </div>

      {/* Stage Wrapper */}
      <div className="relative w-full max-w-[1700px] mx-auto px-3 sm:px-[40px]">
        {/* Left Horizontal Arrow */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous collection"
          className="hidden sm:flex absolute left-1 lg:left-0 top-1/2 -translate-y-1/2 z-10 w-[42px] h-[42px] items-center justify-center bg-transparent border-0 cursor-pointer hover:opacity-70 transition"
        >
          <svg width="34" height="6" viewBox="0 0 34 6" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M0 2.88672L5 -3.26633e-05V5.77347L0 2.88672ZM34 2.88672V3.38672H4.5V2.88672V2.38672H34V2.88672Z"
              fill="#0A0A0A"
            />
          </svg>
        </button>

        {/* Two-Stage Asymmetric Row */}
        <div className="flex w-full gap-[10px] sm:gap-[14px]">
          {/* Left Main Stage */}
          <Link
            to={activeSlide.to}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group relative flex-1 min-w-0 h-[300px] sm:h-[420px] lg:h-[590px] overflow-hidden block text-white"
          >
            <img
              key={activeSlide.id}
              src={activeSlide.image}
              alt={activeSlide.title}
              loading="eager"
              className="fc-hero-slide absolute inset-0 w-full h-full object-cover object-center transition-transform duration-600 ease-out group-hover:scale-[1.06]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/35 to-transparent" />
            <div className="absolute left-5 sm:left-[44px] right-6 bottom-6 sm:bottom-[42px] z-10">
              <h3 className="fc-tenor text-[20px] sm:text-[28px] font-normal leading-[1.15] text-white mb-2">
                {activeSlide.title}
              </h3>
              <span className="relative inline-block text-[14px] sm:text-[17px] font-normal text-white pb-1.5 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-full after:h-px after:bg-white after:origin-left after:scale-x-0 after:transition-transform after:duration-500 group-hover:after:scale-x-100">
                Shop Now
              </span>
            </div>
          </Link>

          {/* Right Narrow Side Preview */}
          <button
            type="button"
            onClick={handleNext}
            className="group relative w-[25%] sm:w-[240px] lg:w-[370px] shrink-0 h-[300px] sm:h-[420px] lg:h-[590px] overflow-hidden block text-white text-left border-0 p-0 cursor-pointer"
          >
            <img
              key={`${nextSlide.id}-side`}
              src={nextSlide.image}
              alt={nextSlide.title}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-600 ease-out group-hover:scale-[1.06]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/35 to-transparent" />
            <div className="hidden sm:block absolute left-5 lg:left-[42px] right-5 bottom-6 sm:bottom-[42px] z-10">
              <h3 className="fc-tenor text-[20px] lg:text-[28px] font-normal leading-[1.15] text-white mb-2 truncate">
                {nextSlide.title}
              </h3>
              <span className="relative inline-block text-[15px] lg:text-[17px] font-normal text-white pb-1.5 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-full after:h-px after:bg-white after:origin-left after:scale-x-0 after:transition-transform after:duration-500 group-hover:after:scale-x-100">
                Shop Now
              </span>
            </div>
          </button>
        </div>

        {/* Right Horizontal Arrow */}
        <button
          type="button"
          onClick={handleNext}
          aria-label="Next collection"
          className="hidden sm:flex absolute right-1 lg:right-0 top-1/2 -translate-y-1/2 z-10 w-[42px] h-[42px] items-center justify-center bg-transparent border-0 cursor-pointer hover:opacity-70 transition"
        >
          <svg width="34" height="6" viewBox="0 0 34 6" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M34 2.88672L29 -3.26633e-05V5.77347L34 2.88672ZM0 2.88672V3.38672H29.5V2.88672V2.38672H0V2.88672Z"
              fill="#0A0A0A"
            />
          </svg>
        </button>
      </div>
    </section>
  );
}
