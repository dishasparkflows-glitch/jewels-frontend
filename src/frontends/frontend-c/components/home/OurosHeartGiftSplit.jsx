import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const GIFT_PENDANT_FRAMES = [
  {
    label: '0.50 CT',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/50_ct_600x600_crop_center.webp?v=1791461998',
    alt: '0.50 CT Round Pendant',
  },
  {
    label: '0.75 CT',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/75_ct_600x600_crop_center.webp?v=1791462003',
    alt: '0.75 CT Round Pendant',
  },
  {
    label: '1.00 CT',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/100_ct_600x600_crop_center.webp?v=1791462002',
    alt: 'Round diamond solitaire pendant with rabbit ear bail and link chain necklace',
  },
];

const PROMO_TILES = [
  {
    id: 'best-selling',
    title: 'Best Selling Jewelry',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/Best_Selling_Jewelry_4bd278cf-531f-437c-9367-87562a1ce34b.webp?v=1791019445&width=1200',
    to: '/shop?sort=trending',
    headingClass: 'text-[#2C2C54]',
  },
  {
    id: 'antique-old-cut',
    title: 'Antique Old Cut Jewelry',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/Antique_Old_Cut_Jewelry.webp?v=1791019446&width=1200',
    to: '/shop?search=old%20cut',
    headingClass: 'text-white',
  },
];

export default function OurosHeartGiftSplit() {
  const [activeFrame, setActiveFrame] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveFrame((prev) => (prev + 1) % GIFT_PENDANT_FRAMES.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      {/* 1. Gift Promo Banner: "A Gift From Our Heart To Yours" */}
      <section className="relative bg-white rounded-[12px] pt-8 pb-8 md:pt-0 md:pb-10 lg:-mt-[20px]">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10">
          {/* Left: Pendant Stack + Caption */}
          <div
            onClick={() =>
              setActiveFrame((prev) => (prev + 1) % GIFT_PENDANT_FRAMES.length)
            }
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                setActiveFrame((prev) => (prev + 1) % GIFT_PENDANT_FRAMES.length);
              }
            }}
            aria-label="Cycle complimentary pendant carat size"
            className="flex flex-col items-center justify-center shrink-0 w-[230px] sm:w-[260px] cursor-pointer select-none"
          >
            <div className="relative w-full h-[220px] sm:h-[260px] flex items-center justify-center">
              {GIFT_PENDANT_FRAMES.map((frame, idx) => (
                <img
                  key={frame.label}
                  src={frame.image}
                  alt={frame.alt}
                  loading="eager"
                  className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${
                    idx === activeFrame ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                />
              ))}
            </div>
            <p className="fc-mulish -mt-5 relative z-10 text-center text-[13px] sm:text-[12px] font-semibold uppercase tracking-[0.08em] text-[#2c2c2c]">
              {GIFT_PENDANT_FRAMES[activeFrame].label}
            </p>
          </div>

          {/* Center Divider */}
          <div
            className="hidden md:block w-px self-stretch min-h-[180px] bg-[#2c2c54]/15 shrink-0"
            role="separator"
          />

          {/* Right: Headline & Tiers */}
          <div className="flex-1 text-center md:py-8">
            <h2 className="fc-tenor text-[22px] sm:text-[27px] lg:text-[30px] font-medium uppercase tracking-[2px] leading-[1.2] text-[#2c2c2c] mb-5">
              A Gift From Our Heart To Yours
            </h2>
            <ul className="fc-mulish space-y-2 text-[13px] sm:text-[15px] lg:text-[18px] text-[#2c2c2c] leading-[1.35]">
              <li>
                <strong className="font-semibold text-black">Spend $999+</strong>
                <span className="mx-1.5">|</span>
                <span>
                  Get <strong className="font-semibold text-black">0.50 ct</strong> Round Pendant FREE
                </span>
              </li>
              <li>
                <strong className="font-semibold text-black">Spend $1,499+</strong>
                <span className="mx-1.5">|</span>
                <span>
                  Get <strong className="font-semibold text-black">0.75 ct</strong> Round Pendant FREE
                </span>
              </li>
              <li>
                <strong className="font-semibold text-black">Spend $1,999+</strong>
                <span className="mx-1.5">|</span>
                <span>
                  Get <strong className="font-semibold text-black">1.00 ct</strong> Round Pendant FREE +{' '}
                  <strong className="font-semibold text-black">Free Shipping</strong>
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 2. Two-Column Full-Width Promo Split */}
      <section className="w-full bg-white">
        <div className="grid grid-cols-1 sm:grid-cols-2">
          {PROMO_TILES.map((tile) => (
            <div
              key={tile.id}
              className="group relative block overflow-hidden bg-[#f0f0f0]"
            >
              <img
                src={tile.image}
                alt={tile.title}
                loading="lazy"
                className="block w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
              />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-[18px] sm:pb-[26px] lg:pb-[50px] text-center bg-gradient-to-t from-black/20 via-transparent to-transparent sm:bg-none">
                <h2
                  className={`fc-tenor text-[20px] lg:text-[28px] font-normal uppercase leading-[1.3] mb-3 lg:mb-4 ${tile.headingClass}`}
                >
                  {tile.title}
                </h2>
                <Link
                  to={tile.to}
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="pointer-events-auto relative overflow-hidden inline-block bg-white text-[#2C2C54] font-medium text-[14px] lg:text-[16px] tracking-[0.5px] px-[44px] py-[10px] lg:px-[60px] lg:py-[13px] transition-colors duration-400 hover:text-white before:content-[''] before:absolute before:inset-0 before:bg-[#2C2C45] before:-translate-x-full before:transition-transform before:duration-400 hover:before:translate-x-0 z-10 before:-z-10"
                >
                  Shop Now
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
