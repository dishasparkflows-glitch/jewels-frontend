import { Link } from 'react-router-dom';

const GIFT_LINKS = [
  { label: 'Gift For Her', to: '/shop?search=gift%20for%20her' },
  { label: 'Gift Card', to: '/shop?search=gift' },
  { label: 'Gift For Him', to: '/shop?search=gift%20for%20him' },
];

export default function OurosPerfectGift() {
  return (
    <section className="w-full bg-white overflow-x-clip">
      {/* Heading */}
      <div className="text-center px-4 sm:px-6 mb-5 sm:mb-[30px] lg:mb-[40px]">
        <h2 className="fc-tenor text-[24px] sm:text-[30px] lg:text-[32px] font-normal uppercase tracking-[2px] leading-tight text-[#0a0a0a] mb-2">
          The Perfect Gift
        </h2>
        <p className="max-w-2xl mx-auto text-[13px] sm:text-[16px] lg:text-[18px] text-[#0a0a0a]/80 tracking-[0.5px] sm:tracking-[1px] leading-relaxed">
          Because Every Special Moment Deserves to Shine.
        </p>
      </div>

      {/* Full-Bleed Art Banner with 3 Gift Links */}
      <div className="relative w-full max-w-[1920px] mx-auto bg-[#fcf9f6] flex items-center justify-center overflow-hidden aspect-[1.035/1] md:aspect-[1.505/1] lg:aspect-[3/1]">
        <picture className="pointer-events-none absolute inset-0 w-full h-full">
          <source
            media="(max-width: 749px)"
            srcSet="https://www.ourosjewels.com/cdn/shop/files/Gift_Section_iPhone_cd1fd4c6-7bf8-45c9-b55d-48b76c5ae92e.webp?v=1791201794&width=1000"
          />
          <source
            media="(min-width: 750px) and (max-width: 1024px)"
            srcSet="https://www.ourosjewels.com/cdn/shop/files/Gift_Section_iPad_e209789f-1741-436a-835d-bf55d3b2f5a2.webp?v=1791201794&width=1600"
          />
          <img
            src="https://www.ourosjewels.com/cdn/shop/files/Gift_Section_Desktop_141958e7-5b7f-4835-b910-75e21a1ae8b4.webp?v=1791201795&width=2400"
            alt="The Perfect Gift"
            loading="lazy"
            className="w-full h-full object-cover object-center"
          />
        </picture>

        <div className="relative z-10 w-full max-w-[1200px] px-4 sm:px-8 text-center">
          <div className="flex flex-col md:flex-row items-center justify-around gap-5 md:gap-[30px]">
            {GIFT_LINKS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-block py-2 text-[24px] sm:text-[32px] lg:text-[35px] font-normal tracking-[2px] lg:tracking-[4px] whitespace-nowrap text-white/70 hover:text-white transition-colors duration-300 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
