import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { bannersAPI, categoriesAPI, productsAPI } from '../../../shared/api/services';

export default function Home({ storeSettings }) {
  const [banners, setBanners] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      bannersAPI.getActive({ platform: 'web' }),
      categoriesAPI.getLookup({ status: 'active' }),
      productsAPI.getAll({ limit: 8, status: 'active' }),
    ])
      .then(([bannerRes, catRes, prodRes]) => {
        if (!active) return;
        const rawBanners = bannerRes.status === 'fulfilled' ? bannerRes.value?.data?.data : [];
        const rawCats = catRes.status === 'fulfilled' ? catRes.value?.data?.data : [];
        const rawProds =
          prodRes.status === 'fulfilled'
            ? prodRes.value?.data?.data?.items || prodRes.value?.data?.data || []
            : [];

        setBanners(Array.isArray(rawBanners) ? rawBanners.filter((b) => b.display?.type === 'herobanner') : []);
        setCategories(Array.isArray(rawCats) ? rawCats.slice(0, 6) : []);
        setProducts(Array.isArray(rawProds) ? rawProds.slice(0, 8) : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const brandName = storeSettings?.businessDetails?.companyName || 'NEIRAH ATELIER';
  const hero = banners[0];
  const heroImage = hero?.media?.url || hero?.image?.url || '';

  return (
    <div className="frontend-b">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0e0e0e]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="font-display text-lg tracking-[0.28em] text-[#e5c98b]">
            {brandName}
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-xs uppercase tracking-[0.2em] text-stone-300">
            <Link to="/" className="hover:text-[#e5c98b] transition">Home</Link>
            <Link to="/collections" className="hover:text-[#e5c98b] transition">Collections</Link>
            <a href="#featured" className="hover:text-[#e5c98b] transition">Signature Pieces</a>
          </nav>
          <span className="rounded-full border border-[#e5c98b]/40 px-3 py-1 text-[10px] uppercase tracking-widest text-[#e5c98b]">
            Frontend B · Minimal Dark
          </span>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-6 py-16 lg:grid-cols-2 lg:py-24">
          <div className="space-y-6">
            <p className="text-xs uppercase tracking-[0.35em] text-[#e5c98b]">
              Modern Architectural Storefront
            </p>
            <h1 className="font-display text-4xl leading-tight text-white sm:text-5xl">
              {hero?.content?.title || 'Sculpted Radiance in Fine Gold & Diamonds'}
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-stone-400">
              {hero?.content?.subtitle ||
                'Powered by your common backend APIs — completely isolated UI, layout, and styling inside src/frontends/frontend-b.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#featured"
                className="rounded-none bg-[#e5c98b] px-7 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-black hover:bg-[#f0d8a2] transition"
              >
                Explore Collection
              </a>
              <Link
                to="/collections"
                className="rounded-none border border-white/25 px-7 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:border-[#e5c98b] transition"
              >
                Browse Categories
              </Link>
            </div>
          </div>

          <div className="relative aspect-[4/3] w-full overflow-hidden border border-white/10 bg-stone-900">
            {heroImage ? (
              <img src={heroImage} alt={hero?.content?.title || 'Hero'} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-stone-500">
                Hero Media Slot (Common Backend)
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      {categories.length > 0 && (
        <section className="border-b border-white/10 bg-[#141414]">
          <div className="mx-auto max-w-7xl px-6 py-12">
            <h2 className="font-display text-xl tracking-[0.15em] text-[#e5c98b] mb-6">
              CURATED CATEGORIES
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {categories.map((cat) => (
                <div
                  key={cat._id}
                  className="border border-white/10 bg-[#1a1a1a] p-4 text-center hover:border-[#e5c98b]/60 transition"
                >
                  {cat.icon?.url && (
                    <img
                      src={cat.icon.url}
                      alt={cat.name}
                      className="mx-auto mb-3 h-14 w-14 rounded-full object-cover"
                    />
                  )}
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-200">{cat.name}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Signature Products */}
      <section id="featured" className="mx-auto max-w-7xl px-6 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-[#e5c98b]">Live Catalog</p>
            <h2 className="font-display text-2xl text-white mt-1">Signature Creations</h2>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs uppercase tracking-widest text-stone-500">
            Loading live catalog…
          </div>
        ) : products.length === 0 ? (
          <div className="border border-white/10 p-10 text-center text-xs text-stone-400">
            No active products returned from API.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((item) => {
              const title = item.basicInfo?.title || item.title || item.name || 'Jewellery Piece';
              const img =
                item.media?.thumbnail?.url ||
                item.media?.images?.[0]?.url ||
                item.thumbnail?.url ||
                item.image?.url ||
                '';
              const price = item.pricing?.salePrice || item.pricing?.mrp || item.price;

              return (
                <article
                  key={item._id}
                  className="group border border-white/10 bg-[#151515] overflow-hidden hover:border-[#e5c98b]/60 transition"
                >
                  <div className="aspect-square bg-stone-900 overflow-hidden">
                    {img ? (
                      <img
                        src={img}
                        alt={title}
                        className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-stone-600">
                        No Image
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-medium text-white truncate">{title}</h3>
                    {price !== undefined && (
                      <p className="mt-1 text-xs text-[#e5c98b]">
                        ₹{Number(price).toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <footer className="border-t border-white/10 py-8 text-center text-xs text-stone-500">
        {brandName} · Running isolated template <code className="text-[#e5c98b]">frontend-b</code>
      </footer>
    </div>
  );
}
