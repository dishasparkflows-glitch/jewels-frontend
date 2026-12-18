import { useMemo } from 'react';
import { Link } from 'react-router-dom';

export default function CustomizedStuds({ gemstoneShapes = [] }) {
  const shapes = useMemo(() => {
    const rawList = Array.isArray(gemstoneShapes)
      ? gemstoneShapes.filter(
          (s) => s && s._id && (s.image?.url || typeof s.image === 'string') && s.name
        )
      : [];

    const total = rawList.length;
    const remainder = total % 4;
    return rawList.map((s, idx) => {
      const imageUrl = typeof s.image === 'string' ? s.image : s.image.url;
      const shapeId = String(s._id);
      let gridColClass = '';
      if (remainder === 2) {
        if (idx === total - 2) gridColClass = 'col-start-2';
        if (idx === total - 1) gridColClass = 'col-start-3';
      } else if (remainder === 1 && idx === total - 1) {
        gridColClass = 'col-start-2';
      }
      return {
        key: shapeId,
        name: s.name,
        image: imageUrl,
        to: `/shop?gemstoneShape=${encodeURIComponent(shapeId)}`,
        gridColClass,
      };
    });
  }, [gemstoneShapes]);

  if (shapes.length === 0) return null;

  return (
    <section className="w-full bg-white">
      <div className="max-w-[1800px] mx-auto px-[10px] sm:px-[51px] lg:px-[60px] pt-[40px] sm:pt-[50px] lg:pt-[70px] pb-8 lg:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Left: Customized Stud Shapes Grid */}
          <div className="w-full flex flex-col items-center">
            <div className="text-center mb-[30px] sm:mb-[40px] lg:mb-[60px]">
              <h2 className="fc-tenor text-[21px] sm:text-[28px] font-normal leading-[1.2] tracking-[0.05em] text-[#0A0A0A] uppercase">
                CUSTOMIZED STUD EARRINGS
              </h2>
            </div>

            <div className="grid grid-cols-4 gap-[10px] sm:gap-[15px] lg:gap-[20px] w-full max-w-[617px] mx-auto px-[5px] lg:px-0">
              {shapes.map((shape) => (
                <div
                  key={shape.key || shape.name}
                  className={`flex items-center justify-center ${shape.gridColClass || ''}`}
                >
                  <Link
                    to={shape.to}
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    aria-label={shape.name}
                    className="group relative flex flex-col items-center transition-transform duration-300 hover:-translate-y-[3px] focus:outline-none"
                  >
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap rounded-md bg-[#2c2c54] px-2.5 py-1 text-[11px] font-medium tracking-[0.04em] text-white shadow-md opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 group-active:opacity-100 group-active:translate-y-0"
                    >
                      {shape.name}
                      <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-[#2c2c54]" />
                    </span>
                    <div className="w-full aspect-square max-w-[120px] flex items-center justify-center rounded-[8px] lg:rounded-[12px] p-0 sm:p-2 lg:p-0">
                      <img
                        src={shape.image}
                        alt={shape.name}
                        loading="lazy"
                        className="w-full h-auto max-h-full block object-contain"
                      />
                    </div>
                  </Link>
                </div>
              ))}
            </div>

            <div className="flex justify-center text-center">
              <Link
                to="/shop?search=stud%20earring"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="fc-tenor inline-block text-[22px] sm:text-[28px] lg:text-[24px] font-normal tracking-[0.1em] text-[#0A0A0A] mt-[20px] sm:mt-[40px] lg:mt-[56px] border-b-2 border-[#0A0A0A] lg:border-b-0 hover:text-[#2c2c54] transition-colors"
              >
                FIND YOUR PERFECT PAIR
              </Link>
            </div>
          </div>

          {/* Right: Studs Lifestyle Image */}
          <div className="w-full h-full flex items-stretch justify-center pb-[30px] lg:pb-0">
            <picture className="block w-full h-full">
              <source
                media="(max-width: 480px)"
                srcSet="https://www.ourosjewels.com/cdn/shop/files/Studs-Customization_Semi_Zoomed_in_2a448528-b57e-49c5-8a86-268dc53e8151.webp?v=1791875151&width=1200"
              />
              <img
                src="https://www.ourosjewels.com/cdn/shop/files/Studs-Customization_Semi_Zoomed_in_81cd4e4f-3d4a-4369-9527-29f96d79f959.webp?v=1791880738&width=1600"
                alt="Customized Stud Earrings"
                loading="lazy"
                className="w-full h-full block object-cover object-center"
              />
            </picture>
          </div>
        </div>
      </div>
    </section>
  );
}
