import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const OUROS_CATEGORIES = [
  {
    id: 'engagement-rings',
    name: 'Engagement Rings',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/Rectangle_13_1.png?v=1785926657&width=500',
    to: '/shop?search=engagement%20ring',
  },
  {
    id: 'bracelets',
    name: 'Bracelets',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/image_1_8e09ee03-8cd8-4fcb-9cab-368af53661d7.png?v=1785926658&width=500',
    to: '/shop?search=bracelet',
  },
  {
    id: 'earrings',
    name: 'Earrings',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/image_3_a174154e-63ff-439a-8d6a-e7946d9ee813.png?v=1785926657&width=500',
    to: '/shop?search=earring',
  },
  {
    id: 'necklaces',
    name: 'Necklaces',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/image_4.png?v=1785926658&width=500',
    to: '/shop?search=necklace',
  },
  {
    id: 'eternity-bands',
    name: 'Eternity Bands',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/image_2_bda0ad0e-76c2-451e-9e1c-5a08a080eacd.png?v=1785926658&width=500',
    to: '/shop?search=eternity%20band',
  },
];

export default function OurosVisionCategories({ categories = [] }) {
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const displayCategories = useMemo(() => {
    const mapped = (Array.isArray(categories) ? categories : [])
      .filter((c) => c && c.name)
      .map((c) => ({
        id: String(c._id || c.slug || c.name),
        name: c.name,
        image: c.icon?.url || c.image?.url || c.banner?.url || '',
        to: `/shop?category=${encodeURIComponent(c.slug || c.name)}`,
      }))
      .filter((c) => Boolean(c.image));

    return mapped.length > 0 ? mapped : OUROS_CATEGORIES;
  }, [categories]);

  const gridColsClass =
    displayCategories.length === 6
      ? 'md:grid md:grid-cols-6 md:overflow-visible'
      : displayCategories.length <= 5
      ? 'md:grid md:grid-cols-5 md:overflow-visible'
      : 'md:flex md:overflow-x-auto';

  const updateArrows = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  };

  const scrollTrack = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const step = el.clientWidth * 0.68;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <>
      {/* 1. Tagline Section: "Your Vision. Our Craftsmanship" */}
      <section className="bg-white pt-[30px] pb-[20px] sm:pt-[40px] sm:pb-[30px] lg:pt-[54px] lg:pb-[32px]">
        <div className="mx-auto max-w-[1100px] px-4 sm:px-10 text-center">
          <h2 className="fc-adelia text-[15px] sm:text-[24px] lg:text-[28px] font-normal text-[#1a1a1a] leading-[1.3] tracking-[0.5px] mb-[22px] sm:mb-[30px] lg:mb-[36px]">
            Your Vision. Our Craftsmanship
          </h2>
          <p className="mx-auto max-w-[1064px] text-[11px] sm:text-[14px] lg:text-[15px] xl:text-[18px] text-[#6D6D6D] leading-[1.7] tracking-[0.3px] font-normal">
            At Ouros Jewels, We Offer Beautifully Crafted Fine Jewelry That Blends Timeless Elegance With Modern Sophistication. Each Piece Is Designed With Care To Mark Life’s Special Occasions And Become Part Of Your Story.
          </p>
        </div>
      </section>

      {/* 2. Dynamic Category Cards */}
      <section className="bg-white mx-auto max-w-[1920px] px-0 md:px-[35px] pt-[10px] md:pt-[40px] pb-6 md:pb-10">
        <div className="relative overflow-hidden">
          <div
            ref={trackRef}
            onScroll={updateArrows}
            className={`flex ${gridColsClass} gap-[14px] sm:gap-[21px] lg:gap-[24px] overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1 px-4 md:px-0`}
          >
            {displayCategories.map((cat) => (
              <Link
                key={cat.id}
                to={cat.to}
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className={`group relative block shrink-0 snap-start cursor-pointer ${
                  displayCategories.length > 6
                    ? 'w-[64%] sm:w-[32%] md:w-[22%]'
                    : 'w-[64%] sm:w-[32%] md:w-auto'
                }`}
              >
                <div className="w-full aspect-[4/5] bg-[#f5f4f2] overflow-hidden">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full block object-cover transition-transform duration-300 ease-out group-hover:scale-[1.07]"
                  />
                </div>
                <div className="pt-[16px] sm:pt-[22px] lg:pt-[26px] px-1 md:px-2 text-center md:text-left">
                  <h3 className="relative inline-block text-[14px] lg:text-[16px] leading-[1.35] font-normal uppercase tracking-[0.8px] text-[#2c2c54] whitespace-normal after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-0 after:bg-[#2C2C54] after:transition-all after:duration-300 group-hover:after:w-full">
                    {cat.name}
                  </h3>
                </div>
              </Link>
            ))}
          </div>

          {/* Mobile/Tablet Slider Arrows */}
          {canPrev && (
            <button
              type="button"
              onClick={() => scrollTrack(-1)}
              aria-label="Previous category"
              className="md:hidden absolute left-1.5 top-[40%] -translate-y-1/2 z-10 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/90 shadow-md text-[#1a1a1a] cursor-pointer"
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
          )}
          {canNext && (
            <button
              type="button"
              onClick={() => scrollTrack(1)}
              aria-label="Next category"
              className="md:hidden absolute right-1.5 top-[40%] -translate-y-1/2 z-10 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/90 shadow-md text-[#1a1a1a] cursor-pointer"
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
          )}
        </div>
      </section>
    </>
  );
}
