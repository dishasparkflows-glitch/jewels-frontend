import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const FEATURE_IMAGE =
  'https://www.ourosjewels.com/cdn/shop/files/Gemstone_Jewelry-01.webp?v=1791552453&width=900';

const GEMSTONE_TABS = [
  {
    key: 'emerald',
    label: 'Emerald',
    href: '/shop?search=emerald',
    items: [
      {
        title: 'Three Stone Emerald Gemstone Halo Ring',
        price: 'From $331 USD',
        to: '/shop?search=emerald%20ring',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJGJ5708_copy_2.webp?v=1791027497&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Lab-Grown-With-Gemstone-Ring.webp?v=1773380957&width=600',
      },
      {
        title: 'Green Emerald Halo Diamond Chandelier Necklace',
        price: 'From $293 USD',
        to: '/shop?search=emerald%20necklace',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJS0524_copy_2.webp?v=1791027533&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Green-Emerald-Gemstone-Pendant.webp?v=1752312807&width=600',
      },
      {
        title: 'Round Cut Gemstone & Diamond Tennis Bracelet',
        price: 'From $416 USD',
        to: '/shop?search=emerald%20bracelet',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJS0922_copy.webp?v=1791027766&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Lab-Diamond-Tennis-Bracelet_653c4abb-b977-476c-9ca0-0b846be759e7.webp?v=1752907044&width=600',
      },
      {
        title: 'Green Heart Cut Black Coating Hoop Earrings',
        price: 'From $272 USD',
        to: '/shop?search=emerald%20earrings',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJS1011_copy_2.webp?v=1791027793&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Lab-Gemstone-Hoop-Earrings.webp?v=1759473944&width=600',
      },
    ],
  },
  {
    key: 'ruby',
    label: 'Ruby',
    href: '/shop?search=ruby',
    items: [
      {
        title: 'Ruby Oval Cut Halo Drop Dangle Earrings',
        price: 'From $382 USD',
        to: '/shop?search=ruby%20earrings',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJ2988_3F_copy.webp?v=1791027832&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Oval-Cut-Ruby-Halo-Drop-Dangle-Earrings.webp?v=1754021347&width=600',
      },
      {
        title: 'Red Ruby Cushion Shape Floral Halo Engagement Ring',
        price: 'From $403 USD',
        to: '/shop?search=ruby%20ring',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJS0764_copy_2.webp?v=1791027864&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Cushion-Shape-Ruby-Halo-Ring.webp?v=1752059558&width=600',
      },
      {
        title: 'Ruby Oval Gemstone Bracelet',
        price: 'From $1,011 USD',
        to: '/shop?search=ruby%20bracelet',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJS0795_copy_2.webp?v=1791027879&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Red-Ruby-Oval-Gemstone-Bracelet.webp?v=1749011969&width=600',
      },
      {
        title: 'Ruby Gemstone & Lab Grown Diamond Necklace',
        price: 'From $4,203 USD',
        to: '/shop?search=ruby%20necklace',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJS0796_copy_2.webp?v=1791027902&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Red-Ruby-Lab-Created-Gemstone-Necklace_63c208ec-4e70-4f5c-be79-ff84761e347c.webp?v=1756125623&width=600',
      },
    ],
  },
  {
    key: 'sapphire',
    label: 'Sapphire',
    href: '/shop?search=sapphire',
    items: [
      {
        title: 'Oval Gemstone Halo Engagement Ring',
        price: 'From $169 USD',
        to: '/shop?search=sapphire%20ring',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJ9465_3F_copy_2.webp?v=1791027939&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJ9465_OJ11536_OJ12078_3F.webp?v=1796627196&width=600',
      },
      {
        title: 'Blue Sapphire And Diamond Floral Cluster Pendant Necklace',
        price: 'From $335 USD',
        to: '/shop?search=sapphire%20necklace',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJS0804_copy_2.webp?v=1791027962&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Diamond___Sapphire_Cluster_Necklace.webp?v=1752311059&width=600',
      },
      {
        title: 'Sapphire Emerald Cut Halo Diamond Bracelet',
        price: 'From $1,929 USD',
        to: '/shop?search=sapphire%20bracelet',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJS0809_copy_2.webp?v=1791027978&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Halo-Diamond-Bracelet.webp?v=1749012022&width=600',
      },
      {
        title: 'Sapphire Lab Gemstone Unicorn Antique Earrings',
        price: 'From $612 USD',
        to: '/shop?search=sapphire%20earrings',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJS0939_copy_2.webp?v=1791028000&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Unicorn-Sapphire-Gemstone-Earring.webp?v=1749027228&width=600',
      },
    ],
  },
  {
    key: 'other',
    label: 'Other',
    href: '/shop?search=gemstone',
    items: [
      {
        title: 'Blue Topaz Oval Gemstone Dangle Earrings',
        price: 'From $667 USD',
        to: '/shop?search=topaz%20earrings',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJ4264_copy.webp?v=1791028030&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Blue-Enamel-Oval-Topaz-Dangle-Earrings.webp?v=1750157319&width=600',
      },
      {
        title: 'Blue Topaz East West Oval With Enamel Cocktail Ring',
        price: 'From $973 USD',
        to: '/shop?search=topaz%20ring',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJ4268_copy_2.webp?v=1791028047&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Pink-Enamel-Cocktail-Ring.webp?v=1759740228&width=600',
      },
      {
        title: 'Sapphire Pink Emerald Cut Bezel Set Eternity Wedding Band',
        price: 'From $399 USD',
        to: '/shop?search=pink%20sapphire',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJ5224_copy_2.webp?v=1791028063&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Sapphire-Pink-Gemstone-Eternity-Band.webp?v=1752751523&width=600',
      },
      {
        title: 'Yellow Emerald Lab Gemstone Double Halo Drop Earrings',
        price: 'From $527 USD',
        to: '/shop?search=gemstone%20earrings',
        primaryImg:
          'https://www.ourosjewels.com/cdn/shop/files/OJS0933_copy_2.webp?v=1791028084&width=600',
        hoverImg:
          'https://www.ourosjewels.com/cdn/shop/files/Double-Halo-Gemstone-Drop-Earring.webp?v=1749009416&width=600',
      },
    ],
  },
];

export default function OurosGemstoneShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const trackRef = useRef(null);

  const activeTab = GEMSTONE_TABS[activeIdx] || GEMSTONE_TABS[0];

  useEffect(() => {
    if (paused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % GEMSTONE_TABS.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    if (trackRef.current) {
      trackRef.current.scrollLeft = 0;
    }
  }, [activeIdx]);

  const scrollCards = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.72, behavior: 'smooth' });
  };

  return (
    <section
      className="bg-white mx-auto max-w-[1800px] px-4 sm:px-5 lg:px-[60px] pt-[30px] sm:pt-[40px] lg:pt-[60px] pb-[15px] lg:pb-0 text-[#1c1c22]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-baseline justify-center md:justify-between gap-4 mb-7">
        <h2 className="fc-tenor text-[22px] sm:text-[30px] font-normal uppercase tracking-[0.08em] text-[#0A0A0A]">
          Gemstone Collection
        </h2>

        <div
          className="flex items-center gap-[30px] md:gap-[40px] lg:gap-[60px] overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Gemstone categories"
        >
          {GEMSTONE_TABS.map((tab, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveIdx(idx);
                  setPaused(true);
                }}
                className={`relative bg-transparent border-0 pt-1 pb-2.5 text-[16px] sm:text-[20px] font-normal uppercase tracking-[0.12em] whitespace-nowrap cursor-pointer transition-colors after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:bg-[#2c2c54] after:transition-all after:duration-400 ${
                  isActive
                    ? 'text-[#1c1c22] after:w-full'
                    : 'text-[#2C2C54] hover:text-[#1c1c22] after:w-0'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Body Grid: Left Sticky Feature Banner + Right 4-Card Row */}
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(156px,260px)_minmax(0,1fr)] lg:grid-cols-[minmax(240px,320px)_minmax(0,1fr)] gap-6 xl:gap-[30px] items-stretch">
        {/* Sticky Left Feature Image (Hidden < 640px; shown as first slide on mobile) */}
        <div className="hidden sm:block relative rounded-[2px] overflow-hidden min-h-[220px] lg:min-h-[400px] bg-[#111]">
          <img
            src={FEATURE_IMAGE}
            alt="Gemstone Collection"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover block"
          />
          <Link
            to={activeTab.href}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="absolute top-[83%] left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white text-[#2C2C54] text-[15px] lg:text-[16px] font-medium px-[32px] lg:px-[41px] py-[10px] whitespace-nowrap z-10 overflow-hidden transition-colors duration-400 hover:text-white before:content-[''] before:absolute before:inset-0 before:bg-[#2C2C45] before:-translate-x-full before:transition-transform before:duration-400 hover:before:translate-x-0 before:-z-10"
          >
            View Products
          </Link>
        </div>

        {/* Right Product Cards Track */}
        <div className="relative min-w-0 overflow-hidden">
          <button
            type="button"
            onClick={() => scrollCards(-1)}
            aria-label="Previous gemstone products"
            className="lg:hidden absolute left-1.5 top-[38%] -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#2C2C54] text-white cursor-pointer shadow-md"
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
            onClick={() => scrollCards(1)}
            aria-label="Next gemstone products"
            className="lg:hidden absolute right-1.5 top-[38%] -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#2C2C54] text-white cursor-pointer shadow-md"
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

          <div
            key={activeTab.key}
            ref={trackRef}
            className="fc-tab-grid-enter flex lg:grid lg:grid-cols-4 gap-[14px] sm:gap-[22px] lg:gap-[27px] xl:gap-[30px] overflow-x-auto lg:overflow-visible snap-x snap-mandatory no-scrollbar pb-1"
          >
            {/* Mobile-only First Slide Banner */}
            <div className="sm:hidden relative shrink-0 w-[64%] min-h-[240px] bg-[#111] overflow-hidden snap-start">
              <img
                src={FEATURE_IMAGE}
                alt={activeTab.label}
                loading="lazy"
                className="w-full h-full object-cover block"
              />
              <Link
                to={activeTab.href}
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="absolute bottom-[18px] left-1/2 -translate-x-1/2 w-[calc(100%-20px)] bg-white text-[#2C2C54] text-[12px] font-medium py-[9px] px-[6px] text-center"
              >
                View Products
              </Link>
            </div>

            {activeTab.items.map((item) => (
              <Link
                key={item.title}
                to={item.to}
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="group shrink-0 w-[64%] sm:w-[210px] lg:w-auto snap-start flex flex-col gap-3 text-[#1c1c22]"
              >
                <span className="relative block w-full aspect-square bg-[#f5f4f2] overflow-hidden">
                  <img
                    src={item.primaryImg}
                    alt={item.title}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover transition-all duration-400 ease-out opacity-100 group-hover:opacity-0 group-hover:scale-[1.04]"
                  />
                  <img
                    src={item.hoverImg}
                    alt={item.title}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover transition-all duration-400 ease-out opacity-0 group-hover:opacity-100 group-hover:scale-[1.04]"
                  />
                </span>
                <span className="text-[16px] leading-[1.4] text-[#4A5565] font-normal line-clamp-2">
                  {item.title}
                </span>
                <span className="text-[15px] sm:text-[18px] font-semibold text-[#4A5565]">
                  {item.price}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
