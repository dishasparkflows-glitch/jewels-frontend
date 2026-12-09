import { useRef } from 'react';
import { Link } from 'react-router-dom';

const CUSTOM_JEWELRY_ITEMS = [
  {
    title: 'Bezel Set Old Mine Marquise Diamond Necklace',
    price: 'From $3,519 USD',
    to: '/shop?search=marquise%20necklace',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/OG0037_1.webp?v=1791028450&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Bezel-Set-Necklace.webp?v=1759915880&width=800',
  },
  {
    title: 'Round Lab Diamond Trinity Hoop Dangle Earrings',
    price: 'From $331 USD',
    to: '/shop?search=trinity%20hoop%20earrings',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/GBJ6298_1.webp?v=1791028473&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Round-Lab-Diamond-Hoop-Dangle-Earrings.webp?v=1780568410&width=800',
  },
  {
    title: 'Pear And Marquise Lab Diamond Hoop Earrings',
    price: 'From $250 USD',
    to: '/shop?search=hoop%20earrings',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/GBJ5964_1.webp?v=1791028516&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Lab-Diamond-Huggie-Hoop-Earrings.webp?v=1784370735&width=800',
  },
  {
    title: 'Blue Topaz Oval Gemstone Dangle Earrings',
    price: 'From $667 USD',
    to: '/shop?search=topaz%20earrings',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/OJ4264_1.webp?v=1791028561&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Blue-Enamel-Oval-Topaz-Dangle-Earrings.webp?v=1750157319&width=800',
  },
  {
    title: 'Old Mine Moval Lab Diamond Bezel Set Pendant',
    price: 'From $243 USD',
    to: '/shop?search=bezel%20pendant',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/OJ6278_1.webp?v=1791028600&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Old-Mine-Moval-Cut-Bezel-Set-Pendant.webp?v=1759902410&width=800',
  },
  {
    title: 'Multi Shape Lab Diamond Bezel Set Linear Drop Earrings',
    price: 'From $5,049 USD',
    to: '/shop?search=drop%20earrings',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/OJ6293_1.webp?v=1791028623&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Lab-Diamond-Liner-Bezel-Set-Drop-Earrings.webp?v=1759474502&width=800',
  },
  {
    title: 'Triangle Cut Bar Chain Necklace',
    price: 'From $1,882 USD',
    to: '/shop?search=chain%20necklace',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/OJ7383_1.webp?v=1791028643&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Antique-Lab-Diamond-Bar-Chain-Necklace.webp?v=1764314971&width=800',
  },
  {
    title: 'Princess Ruby Gemstone Fleur De Lis Pendant',
    price: 'From $1,627 USD',
    to: '/shop?search=ruby%20pendant',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/OJ8199_1.webp?v=1791028678&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Garnet-Fleur-De-Lis-Pendant.webp?v=1773311923&width=800',
  },
  {
    title: 'Ruby Princess Gemstone Criss Cross Pendant',
    price: 'From $178 USD',
    to: '/shop?search=ruby%20pendant',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/OJ8217_1.webp?v=1791028698&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Ruby-Princess-Gemstone-Religious-Pendant.webp?v=1784548342&width=800',
  },
  {
    title: 'Pear Diamond Bezel Set Dangle Earrings',
    price: 'From $977 USD',
    to: '/shop?search=pear%20earrings',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/OJ10041_1.webp?v=1791028733&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Pear-Diamond-Bezel-Earrings.webp?v=1774083420&width=800',
  },
  {
    title: 'Pear Diamond Bezel Set Lariat Tennis Necklace',
    price: 'From $4,896 USD',
    to: '/shop?search=tennis%20necklace',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/OJ10045_1.webp?v=1791028759&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Y-Shape-Lab-Diamond-Necklace_7d159a19-1dd6-41ce-af33-b606931d6fb4.webp?v=1773645623&width=800',
  },
  {
    title: 'Round Lab Diamond Black Coated Flower Pendant',
    price: 'From $395 USD',
    to: '/shop?search=flower%20pendant',
    primaryImg:
      'https://www.ourosjewels.com/cdn/shop/files/OJ12129_1.webp?v=1791028782&width=800',
    hoverImg:
      'https://www.ourosjewels.com/cdn/shop/files/Floral-Shape-Round-Diamond-Black-Coated-Pendant.webp?v=1786102300&width=800',
  },
];

export default function OurosArtOfCustomJewelry() {
  const trackRef = useRef(null);

  const scrollTrack = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: 'smooth' });
  };

  return (
    <section className="w-full bg-white py-[30px] lg:py-[60px]">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(228px,620px)_1fr] items-start gap-5 lg:gap-0">
        {/* Left Heading Column */}
        <div className="flex flex-col gap-3.5 px-5 lg:pl-[clamp(20px,5vw,70px)] lg:pr-6 pt-2.5 text-center lg:text-left items-center lg:items-start">
          <h2 className="fc-tenor text-[24px] sm:text-[30px] lg:text-[37px] leading-[1.35] lg:leading-[52px] text-[#0A0A0A] uppercase font-normal tracking-[0.01em]">
            The Art of Custom Jewelry
          </h2>
          <Link
            to="/custom-design"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="hidden lg:inline-block text-[20px] tracking-[0.03em] underline underline-offset-4 text-[#0A0A0A] hover:text-[#2c2c54] transition-colors"
          >
            Explore Now
          </Link>
        </div>

        {/* Right Carousel Column */}
        <div className="relative min-w-0 px-4 lg:px-0 lg:pr-[60px]">
          <div className="relative overflow-hidden">
            <ul
              ref={trackRef}
              className="flex gap-4 lg:gap-[clamp(16px,2vw,28px)] overflow-x-auto snap-x snap-mandatory no-scrollbar m-0 p-0 list-none"
            >
              {CUSTOM_JEWELRY_ITEMS.map((item) => (
                <li
                  key={item.title}
                  className="shrink-0 w-[62%] sm:w-[29%] lg:w-[calc((100%-3*clamp(16px,2vw,28px))/4)] snap-start"
                >
                  <Link
                    to={item.to}
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="group flex flex-col gap-3.5 text-[#0A0A0A]"
                  >
                    <span className="relative block aspect-square w-full overflow-hidden bg-[#f1f1f1]">
                      <img
                        src={item.primaryImg}
                        alt={item.title}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover transition-all duration-400 opacity-100 group-hover:opacity-0 group-hover:scale-[1.04]"
                      />
                      <img
                        src={item.hoverImg}
                        alt={item.title}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover transition-all duration-400 opacity-0 group-hover:opacity-100 group-hover:scale-[1.04]"
                      />
                    </span>
                    <span className="text-[14px] sm:text-[15px] leading-[1.4] text-[#4A5565] line-clamp-2">
                      {item.title}
                    </span>
                    <span className="text-[15px] sm:text-[16px] font-semibold text-[#4A5565]">
                      {item.price}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            {/* Navigation Arrows */}
            <button
              type="button"
              onClick={() => scrollTrack(-1)}
              aria-label="Previous custom jewelry"
              className="flex absolute left-2 top-[38%] -translate-y-1/2 z-10 h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#2c2c54] shadow-md hover:bg-[#2c2c54] hover:text-white transition cursor-pointer"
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
              onClick={() => scrollTrack(1)}
              aria-label="Next custom jewelry"
              className="flex absolute right-2 top-[38%] -translate-y-1/2 z-10 h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#2c2c54] shadow-md hover:bg-[#2c2c54] hover:text-white transition cursor-pointer"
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

          {/* Mobile / Tablet Explore Now CTA */}
          <div className="lg:hidden flex justify-center mt-6">
            <Link
              to="/custom-design"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-block bg-[#2c2c54] text-white px-[53px] py-[16px] text-[14px] font-normal"
            >
              Explore Now
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
