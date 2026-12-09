import { useState } from 'react';
import { Link } from 'react-router-dom';

const DIAMOND_CUTS = [
  {
    key: 'brilliant',
    label: 'Brilliant Cut',
    to: '/shop?search=brilliant%20cut',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/Stones_-Brilliant_cut_Diams.webp?v=1791019980&width=1600',
    alt: 'Collections of brilliant cut loose diamonds in multiple shapes',
  },
  {
    key: 'old-cut',
    label: 'Old Cut',
    to: '/shop?search=old%20cut',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/178575f999582a798d4d0cfe55ae181d703ebc6e.png?v=1786082702&width=1600',
    alt: 'Collection of old cut diamonds in round, oval, pear, marquise, and rectangular shapes on silk',
  },
  {
    key: 'antique-cut',
    label: 'Antique Cut',
    to: '/shop?search=antique%20cut',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/3d0f5cb504cd9a3506b6b6ecadd2e66281ffc929.png?v=1786082702&width=1600',
    alt: 'Five unique shaped diamonds featuring geometric shapes on a blue silk backdrop',
  },
  {
    key: 'matching-pair',
    label: 'Matching Pair',
    to: '/shop?search=matching%20pair',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/d1351e9772490375ec8ad074c78dff610cde13b0.png?v=1786082703&width=1600',
    alt: 'Collection of geometric loose diamonds in baguette, trapezoid, and kite shapes',
  },
  {
    key: 'color-diamonds',
    label: 'Color Diamonds',
    to: '/shop?search=color%20diamond',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/2b885d5d6770cca4bde71ea2ae3b738e7e2de00f.png?v=1786082702&width=1600',
    alt: 'Fancy colored diamonds in green, blue, yellow, champagne, brown, and pink shades in multi shape',
  },
];

export default function OurosDiamondCuts() {
  const [activeIdx, setActiveIdx] = useState(0);

  const prevSlide = () =>
    setActiveIdx((prev) => (prev - 1 + DIAMOND_CUTS.length) % DIAMOND_CUTS.length);
  const nextSlide = () =>
    setActiveIdx((prev) => (prev + 1) % DIAMOND_CUTS.length);

  return (
    <section
      aria-label="Diamond Cuts"
      className="bg-white w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-[60px] py-[40px] lg:py-[70px]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(196px,422px)_1fr] gap-6 lg:gap-[clamp(24px,4vw,64px)] items-center">
        {/* Desktop Vertical Tabs */}
        <ul className="hidden lg:flex flex-col list-none m-0 p-0 gap-2">
          {DIAMOND_CUTS.map((cut, idx) => {
            const isActive = idx === activeIdx;
            return (
              <li key={cut.key}>
                <Link
                  to={cut.to}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className={`relative inline-block text-[#4A5565] text-[28px] xl:text-[35px] font-medium tracking-[0.06em] uppercase leading-[1.45] after:content-[''] after:absolute after:left-0 after:bottom-[4px] after:h-[1px] after:bg-[#4A5565] after:transition-all after:duration-400 ${
                    isActive ? 'after:w-full' : 'after:w-0 hover:after:w-full'
                  }`}
                >
                  {cut.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Visual Panel */}
        <div className="relative min-w-0">
          <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#e9ecf1]">
            {DIAMOND_CUTS.map((cut, idx) => {
              const isActive = idx === activeIdx;
              return (
                <div
                  key={cut.key}
                  className={`absolute inset-0 transition-opacity duration-400 ${
                    isActive ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none z-0'
                  }`}
                >
                  <Link
                    to={cut.to}
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="block w-full h-full"
                  >
                    <img
                      src={cut.image}
                      alt={cut.alt}
                      loading="lazy"
                      className="w-full h-full object-cover block"
                    />
                    <span className="lg:hidden absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-4 py-3 text-center text-[15px] font-medium uppercase tracking-[0.1em] text-white">
                      {cut.label}
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Mobile Arrows */}
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous cut"
            className="lg:hidden absolute left-2 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#2c2c54] text-white shadow-md cursor-pointer"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
              <path
                d="M15 18L9 12L15 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next cut"
            className="lg:hidden absolute right-2 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#2c2c54] text-white shadow-md cursor-pointer"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
              <path
                d="M9 6L15 12L9 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
