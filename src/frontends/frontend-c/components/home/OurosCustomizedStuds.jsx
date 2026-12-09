import { useMemo } from 'react';
import { Link } from 'react-router-dom';

const STUD_SHAPES = [
  {
    name: 'Round',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/Round_5260dfed-1b11-4795-afaf-86b29d729ffe.webp?v=1791019532&width=200',
    to: '/shop?search=round%20stud',
  },
  {
    name: 'Asscher',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/Asscher_77d1bb28-0361-468b-b163-5a7aeb4245fd.webp?v=1791019562&width=200',
    to: '/shop?search=asscher%20stud',
  },
  {
    name: 'Princess',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/Princess_5769855a-ad7f-4a77-abff-bb84b314df20.webp?v=1791019615&width=200',
    to: '/shop?search=princess%20stud',
  },
  {
    name: 'Emerald',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/Emerald_550075c0-1ce2-4e34-86a9-eb65375a3ab5.webp?v=1791019643&width=200',
    to: '/shop?search=emerald%20stud',
  },
  {
    name: 'Oval',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/0b0ad7ac0e1b3ff8a23798d97271b2309849fa91_1.png?v=1786444942&width=200',
    to: '/shop?search=oval%20stud',
  },
  {
    name: 'Marquise',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/c6d866e92d13808913b0023d85d0568852a13994_1.png?v=1786445051&width=200',
    to: '/shop?search=marquise%20stud',
  },
  {
    name: 'Pear',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/41e1a64dda880a2f7f0d55bb66fc7611bdd69a6b_1.png?v=1786445080&width=200',
    to: '/shop?search=pear%20stud',
  },
  {
    name: 'Radiant',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/f6075584e718c6877821ea82f9ba13b2e8be95ef_1.png?v=1786445109&width=200',
    to: '/shop?search=radiant%20stud',
  },
  {
    name: 'Cushion',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/84e63d350e21aea505804cdac0a9afb85b3f7d54_1.png?v=1786445149&width=200',
    to: '/shop?search=cushion%20stud',
    gridColClass: 'col-start-2',
  },
  {
    name: 'Heart',
    image:
      'https://www.ourosjewels.com/cdn/shop/files/af22b9d2186c2f8513cd8bda1bcfd4a8cc8cd09f.png?v=1786445178&width=200',
    to: '/shop?search=heart%20stud',
    gridColClass: 'col-start-3',
  },
];

export default function OurosCustomizedStuds({ gemstoneShapes = [] }) {
  const shapes = useMemo(() => {
    const rawList = Array.isArray(gemstoneShapes)
      ? gemstoneShapes.filter((s) => s && (s.image?.url || typeof s.image === 'string') && s.name)
      : [];

    if (rawList.length === 0) return STUD_SHAPES;

    const total = rawList.length;
    const remainder = total % 4;
    return rawList.map((s, idx) => {
      const imageUrl = typeof s.image === 'string' ? s.image : s.image?.url || '';
      const paramVal = s.code || s.name;
      let gridColClass = '';
      if (remainder === 2) {
        if (idx === total - 2) gridColClass = 'col-start-2';
        if (idx === total - 1) gridColClass = 'col-start-3';
      } else if (remainder === 1 && idx === total - 1) {
        gridColClass = 'col-start-2';
      }
      return {
        key: String(s._id || s.code || s.name),
        name: s.name,
        image: imageUrl,
        to: `/shop?gemstoneShape=${encodeURIComponent(paramVal)}`,
        gridColClass,
      };
    });
  }, [gemstoneShapes]);

  return (
    <section className="w-full bg-white">
      <div className="grid grid-cols-1 lg:grid-cols-2 items-center gap-[30px] lg:gap-0">
        {/* Left: Gemstone Shapes Grid */}
        <div className="px-[10px] sm:px-[51px] lg:px-8 pt-[40px] sm:pt-[50px] lg:pt-[80px] pb-4 lg:pb-10">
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
                  title={`${shape.name} Stud Earrings`}
                  className="group flex flex-col items-center transition-transform duration-300 hover:-translate-y-[3px]"
                >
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
              className="fc-tenor inline-block text-[22px] sm:text-[28px] lg:text-[24px] font-normal tracking-[0.1em] text-[#0A0A0A] mt-[20px] sm:mt-[50px] lg:mt-[80px] mb-0 sm:mb-[30px] lg:mb-[60px] border-b-2 border-[#0A0A0A] lg:border-b-0 hover:text-[#2c2c54] transition-colors"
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
    </section>
  );
}
