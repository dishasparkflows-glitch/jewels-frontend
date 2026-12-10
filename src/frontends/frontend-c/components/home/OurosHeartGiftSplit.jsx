import { Link } from 'react-router-dom';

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
  return (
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
  );
}
