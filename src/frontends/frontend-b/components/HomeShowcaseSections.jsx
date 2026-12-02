import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineChevronRight,
  HiOutlineShieldCheck,
  HiOutlineRefresh,
  HiOutlineTruck,
  HiOutlineSparkles,
  HiStar,
} from 'react-icons/hi';
import { getProductDetailPath, getProductPrice, getProductTitle } from '../utils/media';
import ProductCardMedia from './ProductCardMedia';
import RevealSection from './RevealSection';
import InstagramEmbed from './InstagramEmbed';
import WishlistHeartButton from './WishlistHeartButton';
import ShopWithConfidenceCard from './ShopWithConfidenceCard';

const DEFAULT_TRUST_PILLARS = [
  {
    title: '100% Certified Jewellery',
    subtitle: 'IGI Certified Diamonds & BIS Hallmarked Gold',
    icon: HiOutlineShieldCheck,
  },
  {
    title: '15-Day Easy Returns',
    subtitle: 'Hassle-free money-back & transparent exchange',
    icon: HiOutlineRefresh,
  },
  {
    title: 'Insured Free Delivery',
    subtitle: 'Tamper-proof insured shipping across India',
    icon: HiOutlineTruck,
  },
  {
    title: 'Crafted Bespoke Design',
    subtitle: 'Tailored pieces with lifetime buyback promise',
    icon: HiOutlineSparkles,
  },
];

export default function HomeShowcaseSections({
  featuredItems = [],
  productSections = {},
  reviews = [],
  instagramPosts = [],
  storeSettings = {},
}) {
  const [activeProductTab, setActiveProductTab] = useState('all');

  const celebrateList = useMemo(
    () => featuredItems.filter((f) => String(f.display?.type || 'Celebrate') === 'Celebrate'),
    [featuredItems]
  );
  const giftsList = useMemo(
    () => featuredItems.filter((f) => String(f.display?.type || '') === 'Gifts'),
    [featuredItems]
  );

  // Merge available home product buckets cleanly
  const availableTabs = useMemo(() => {
    const gold = Array.isArray(productSections.gold) ? productSections.gold : [];
    const mostLoved = Array.isArray(productSections.mostLoved) ? productSections.mostLoved : [];
    const silver = Array.isArray(productSections.silver) ? productSections.silver : [];
    const trending = Array.isArray(productSections.trending) ? productSections.trending : [];

    const allMap = new Map();
    [...trending, ...mostLoved, ...gold, ...silver].forEach((p) => {
      if (p?._id && !allMap.has(String(p._id))) allMap.set(String(p._id), p);
    });

    const tabs = [{ key: 'all', label: 'Trending & Loved', items: Array.from(allMap.values()) }];
    if (gold.length > 0) tabs.push({ key: 'gold', label: 'Gold & Diamond', items: gold });
    if (silver.length > 0) tabs.push({ key: 'silver', label: 'Silver Edit', items: silver });
    if (trending.length > 0) tabs.push({ key: 'trending', label: 'New Arrivals', items: trending });
    return tabs;
  }, [productSections]);

  const currentTab =
    availableTabs.find((t) => t.key === activeProductTab) || availableTabs[0] || { items: [] };

  const trustBadges = useMemo(() => {
    const custom = Array.isArray(storeSettings?.trustBadges)
      ? storeSettings.trustBadges.filter((b) => b?.title)
      : [];
    return custom.length > 0 ? custom : null;
  }, [storeSettings?.trustBadges]);

  return (
    <div className="space-y-12 sm:space-y-16 pb-12">
      {/* ─── 1. Trending & Best Sellers Product Grid ─── */}
      {currentTab.items.length > 0 && (
        <RevealSection>
        <section className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10">
          <div className="text-center space-y-3 mb-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
                Handpicked Designs
              </p>
              <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#241b52] mt-0.5">
                Most Loved Creations
              </h2>
            </div>

            {availableTabs.length > 1 && (
              <div className="flex flex-wrap justify-center gap-1.5">
                {availableTabs.map((tab) => {
                  const active = currentTab.key === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveProductTab(tab.key)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                        active
                          ? 'bg-[#241b52] text-white'
                          : 'bg-[#f4f2ff] text-[#241b52] hover:bg-[#eae8ff]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {currentTab.items.slice(0, 8).map((item) => {
              const title = getProductTitle(item);
              const price = getProductPrice(item);
              return (
                <Link
                  key={item._id}
                  to={getProductDetailPath(item)}
                  state={{ previewProduct: item }}
                  className="fb-shine-card group overflow-hidden rounded-2xl border border-[#eceaf6] bg-white hover:border-[#6f57d2]/45 hover:-translate-y-1 hover:shadow-lg transition-all duration-300"
                >
                  <div className="relative aspect-square overflow-hidden bg-[#f7f6fd]">
                    <WishlistHeartButton product={item} />
                    <ProductCardMedia item={item} title={title} />
                  </div>
                  <div className="p-3.5">
                    <h3 className="truncate text-xs sm:text-sm font-medium text-[#241b52]">{title}</h3>
                    {price !== undefined && (
                      <p className="mt-1 text-xs sm:text-sm font-semibold text-[#6f57d2]">
                        ₹{Number(price).toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
        </RevealSection>
      )}

      {/* ─── 2. Celebrate & Gifts Occasions (CaratLane / Kisna style) ─── */}
      {(celebrateList.length > 0 || giftsList.length > 0) && (
        <RevealSection>
        <section className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10">
          <div className="relative text-center mb-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
              Curated Moments
            </p>
            <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#241b52] mt-0.5">
              Celebrate &amp; Gifting Edits
            </h2>
            <Link
              to="/shop"
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#241b52] hover:text-[#6f57d2] transition sm:mt-0 sm:absolute sm:right-0 sm:bottom-0.5"
            >
              Explore All <HiOutlineChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...celebrateList, ...giftsList].slice(0, 8).map((item) => {
              const catSlug = item.categoryId?.slug || item.categoryId?._id || '';
              const link = catSlug
                ? `/shop?category=${encodeURIComponent(catSlug)}`
                : `/shop?search=${encodeURIComponent(item.name || '')}`;
              return (
                <Link
                  key={item._id}
                  to={link}
                  className="group relative overflow-hidden rounded-2xl border border-[#eceaf6] bg-[#faf9ff] shadow-2xs hover:shadow-md transition"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#f2effd]">
                    {item.image?.url ? (
                      <img
                        src={item.image.url}
                        alt={item.name}
                        className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[#8d86aa]">
                        {item.name}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between bg-white px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="text-[9.5px] font-semibold uppercase tracking-widest text-[#6f57d2]">
                        {item.display?.type || 'Celebrate'}
                      </p>
                      <h3 className="truncate text-xs sm:text-sm font-medium text-[#241b52]">
                        {item.name}
                      </h3>
                    </div>
                    <HiOutlineChevronRight className="h-4 w-4 text-[#5a527a] shrink-0" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
        </RevealSection>
      )}

      {/* ─── 3. EloraLab-Inspired Bespoke + Trust Assurance Strip ─── */}
      <RevealSection>
      <section className="bg-[#f7f5ff] border-y border-[#eceaf6] py-10 sm:py-12">
        <div className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 rounded-2xl bg-gradient-to-r from-[#241b52] via-[#34276e] to-[#4c3c94] p-6 sm:p-10 text-white">
            <div className="max-w-xl space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#dcd8fa]">
                Rare By Design · Ethical Craftsmanship
              </p>
              <h2 className="fb-brand-font text-2xl sm:text-3xl font-medium">
                Designed Without Limits
              </h2>
              <p className="text-xs sm:text-sm text-[#e8e5ff]/90 leading-relaxed">
                From certified lab-grown solitaires to bespoke heirloom gold, customize every detail with our master jewellers or visit a showroom near you.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/custom-design"
                className="rounded-full bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#241b52] hover:bg-[#eae8ff] transition"
              >
                Start Custom Design
              </Link>
              <Link
                to="/stores"
                className="rounded-full border border-white/40 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/10 transition"
              >
                Locate Store
              </Link>
            </div>
          </div>

          {trustBadges ? (
            <ShopWithConfidenceCard storeSettings={storeSettings} />
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {DEFAULT_TRUST_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="flex items-start gap-3 rounded-2xl border border-[#e3dff7] bg-white p-4 shadow-2xs"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eae8ff] text-[#241b52]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-[#241b52]">{pillar.title}</h3>
                      <p className="mt-0.5 text-[11px] text-[#5a527a] leading-snug">{pillar.subtitle}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
      </RevealSection>

      {/* ─── 4. Client Love (Reviews) ─── */}
      {reviews.length > 0 && (
        <RevealSection>
        <section className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10">
          <div className="text-center mb-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
              Verified Stories
            </p>
            <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#241b52]">
              Loved By Our Patrons
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {reviews.slice(0, 4).map((rev, idx) => {
              const rating = Math.min(5, Math.max(1, Number(rev.review?.rating || rev.rating || 5)));
              return (
                <article
                  key={rev._id || idx}
                  className="rounded-2xl border border-[#eceaf6] bg-white p-5 shadow-2xs flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-0.5 text-[#f0b429]">
                      {Array.from({ length: rating }).map((_, sIdx) => (
                        <HiStar key={sIdx} className="h-4 w-4" />
                      ))}
                    </div>
                    {(rev.review?.title || rev.title) && (
                      <h3 className="text-xs font-semibold text-[#241b52]">
                        {rev.review?.title || rev.title}
                      </h3>
                    )}
                    <p className="text-xs text-[#5a527a] leading-relaxed line-clamp-3">
                      &ldquo;{rev.review?.comment || rev.comment}&rdquo;
                    </p>
                  </div>
                  <p className="text-[11px] font-semibold text-[#241b52]">
                    — {rev.customer?.name || rev.clientName || 'Verified Client'}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
        </RevealSection>
      )}

      {/* ─── 5. Instagram Community Strip (4-Column Interactive Reels Embed) ─── */}
      {instagramPosts.length > 0 && (
        <RevealSection>
        <section className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10">
          <div className="text-center mb-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
              As Seen On Social
            </p>
            <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#241b52]">
              Styled In Real Life
            </h2>
            {storeSettings?.socialMedia?.instagram && (
              <a
                href={storeSettings.socialMedia.instagram}
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-block text-xs font-medium text-[#6f57d2] hover:underline"
              >
                Follow us on Instagram
              </a>
            )}
          </div>

          <div className="flex flex-row overflow-x-auto lg:grid lg:grid-cols-4 gap-5 justify-start lg:justify-items-center pb-2 snap-x snap-mandatory no-scrollbar">
            {instagramPosts.slice(0, 4).map((post, idx) => (
              <div key={post._id || idx} className="snap-center shrink-0 flex justify-center w-auto lg:w-full">
                {post.thumbnail?.url || post.image?.url ? (
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noreferrer"
                    className="fb-shine-card group relative h-[380px] w-[280px] overflow-hidden rounded-2xl border border-[#eceaf6] bg-[#f7f6fd] shadow-2xs hover:shadow-md transition"
                  >
                    <img
                      src={post.thumbnail?.url || post.image?.url}
                      alt={post.title || 'Instagram reel'}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  </a>
                ) : (
                  <div className="h-[380px] w-[280px] relative overflow-hidden rounded-2xl border border-[#eceaf6] bg-white shadow-2xs hover:shadow-md transition">
                    <div className="h-[445px] w-[329px] scale-[0.85] origin-top-left">
                      <InstagramEmbed url={post.url} captioned={false} />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
        </RevealSection>
      )}
    </div>
  );
}
