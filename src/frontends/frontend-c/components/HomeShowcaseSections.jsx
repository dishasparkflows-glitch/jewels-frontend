import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineChevronRight,
  HiStar,
} from 'react-icons/hi';
import {
  formatInr,
  getProductDetailPath,
  getProductPrice,
  getProductTitle,
  getReviewImageUrl,
} from '../../../shared/utils/media';
import { useCurrency } from '../contexts/CurrencyContext';
import ProductCardMedia from './ProductCardMedia';
import RevealSection from './RevealSection';
import InstagramEmbed from './InstagramEmbed';
import WishlistHeartButton from './WishlistHeartButton';
import ShopWithConfidenceCard from './ShopWithConfidenceCard';

export default function HomeShowcaseSections({
  featuredItems = [],
  productSections = {},
  reviews = [],
  instagramPosts = [],
  storeSettings = {},
}) {
  useCurrency();
  const [activeProductTab, setActiveProductTab] = useState('');
  const [brokenReviewImages, setBrokenReviewImages] = useState({});

  const celebrateList = useMemo(
    () => featuredItems.filter((f) => f.display?.type === 'Celebrate'),
    [featuredItems]
  );
  const giftsList = useMemo(
    () => featuredItems.filter((f) => String(f.display?.type || '') === 'Gifts'),
    [featuredItems]
  );

  // Build available home product category tabs
  const availableTabs = useMemo(() => {
    const gold = Array.isArray(productSections.gold) ? productSections.gold : [];
    const silver = Array.isArray(productSections.silver) ? productSections.silver : [];
    const trending = Array.isArray(productSections.trending) ? productSections.trending : [];

    const tabs = [];
    if (gold.length > 0) tabs.push({ key: 'gold', label: 'Gold & Diamond', items: gold });
    if (silver.length > 0) tabs.push({ key: 'silver', label: 'Silver Edit', items: silver });
    if (trending.length > 0) tabs.push({ key: 'trending', label: 'New Arrivals', items: trending });
    return tabs;
  }, [productSections]);

  const currentTab =
    availableTabs.find((t) => t.key === activeProductTab) || availableTabs[0] || { items: [] };

  return (
    <div className="space-y-12 sm:space-y-16 pb-12">
      {/* ─── 1. Trending & Best Sellers Product Grid ─── */}
      {currentTab.items.length > 0 && (
        <RevealSection>
        <section className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10">
          <div className="text-center space-y-3 mb-6">
            <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#2c2c54]">
              Most Loved Creations
            </h2>

            {availableTabs.length > 1 && (
              <div className="flex flex-wrap justify-center gap-2">
                {availableTabs.map((tab) => {
                  const active = currentTab.key === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveProductTab(tab.key)}
                      className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-300 cursor-pointer hover:scale-[1.03] active:scale-[0.97] ${
                        active
                          ? 'bg-[#2c2c54] text-white shadow-sm shadow-[#2c2c54]/20'
                          : 'bg-[#f4f2ff] text-[#2c2c54] hover:bg-[#e8e3ff]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div
            key={currentTab.key}
            className="fb-tab-grid-enter grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5"
          >
            {currentTab.items.slice(0, 8).map((item, idx) => {
              const title = getProductTitle(item);
              const price = getProductPrice(item);
              return (
                <div
                  key={item._id}
                  style={{ animationDelay: `${idx * 55}ms` }}
                  className="h-full"
                >
                  <Link
                    to={getProductDetailPath(item)}
                    state={{ previewProduct: item }}
                    className="fb-shine-card group flex flex-col h-full overflow-hidden rounded-2xl border border-[#eceaf6] bg-white hover:border-[#2c2c54]/45 hover:-translate-y-1.5 hover:shadow-[0_18px_36px_-16px_rgba(36,27,82,0.18)] transition-all duration-300"
                  >
                    <div className="relative aspect-square overflow-hidden bg-[#f7f6fd]">
                      <WishlistHeartButton product={item} />
                      <ProductCardMedia item={item} title={title} />
                    </div>
                    <div className="p-3.5">
                      <h3 className="truncate text-xs sm:text-sm font-medium text-[#2c2c54] group-hover:text-[#2c2c54] transition-colors">
                        {title}
                      </h3>
                      {price !== undefined && (
                        <p className="mt-1 text-xs sm:text-sm font-semibold text-[#2c2c54]">
                          {formatInr(price)}
                        </p>
                      )}
                    </div>
                  </Link>
                </div>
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
            <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#2c2c54] mt-0.5">
              Celebrate &amp; Gifting Edits
            </h2>
            <Link
              to="/shop"
              className="group mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#2c2c54] hover:text-[#2c2c54] transition sm:mt-0 sm:absolute sm:right-0 sm:bottom-0.5"
            >
              <span>Explore All</span>
              <HiOutlineChevronRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...celebrateList, ...giftsList].slice(0, 8).map((item, idx) => {
              const catSlug = item.categoryId?.slug || item.categoryId?._id || '';
              const link = catSlug
                ? `/shop?category=${encodeURIComponent(catSlug)}`
                : `/shop?search=${encodeURIComponent(item.name || '')}`;
              return (
                <div
                  key={item._id}
                  style={{ '--fc-stagger-delay': `${idx * 65}ms` }}
                  className="fb-stagger-child"
                >
                  <Link
                    to={link}
                    className="fb-shine-card group relative block overflow-hidden rounded-2xl border border-[#eceaf6] bg-[#faf9ff] shadow-2xs hover:-translate-y-1.5 hover:border-[#2c2c54]/40 hover:shadow-[0_18px_36px_-16px_rgba(36,27,82,0.16)] transition-all duration-300"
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
                        <p className="text-[9.5px] font-semibold uppercase tracking-widest text-[#2c2c54]">
                          {item.display?.type || 'Celebrate'}
                        </p>
                        <h3 className="truncate text-xs sm:text-sm font-medium text-[#2c2c54] group-hover:text-[#2c2c54] transition-colors">
                          {item.name}
                        </h3>
                      </div>
                      <HiOutlineChevronRight className="h-4 w-4 text-[#5a527a] shrink-0 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#2c2c54]" />
                    </div>
                  </Link>
                </div>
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
          <div
            onPointerMove={(e) => {
              if (e.pointerType && e.pointerType !== 'mouse') return;
              const rect = e.currentTarget.getBoundingClientRect();
              if (!rect.width || !rect.height) return;
              e.currentTarget.style.setProperty('--fc-spot-x', `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
              e.currentTarget.style.setProperty('--fc-spot-y', `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
            }}
            className="fb-bespoke-stage group/bespoke flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 rounded-2xl bg-gradient-to-r from-[#2c2c54] via-[#34276e] to-[#4c3c94] p-6 sm:p-10 text-white shadow-[0_20px_48px_-24px_rgba(36,27,82,0.55)]"
          >
            <div className="fb-bespoke-orb-1" aria-hidden="true" />
            <div className="fb-bespoke-orb-2" aria-hidden="true" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 group-hover/bespoke:opacity-100 transition-opacity duration-500"
              style={{
                background:
                  'radial-gradient(360px circle at var(--fc-spot-x, 50%) var(--fc-spot-y, 50%), rgba(220, 210, 255, 0.16), transparent 70%)',
              }}
            />

            <div className="relative z-10 max-w-xl space-y-2">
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
            <div className="relative z-10 flex flex-wrap gap-3 shrink-0">
              <Link
                to="/custom-design"
                className="fb-shine-card group inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#2c2c54] shadow-sm hover:bg-[#f2f0fa] hover:-translate-y-0.5 hover:shadow-lg active:scale-95 transition-all duration-300"
              >
                <span>Start Custom Design</span>
                <HiOutlineChevronRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          <ShopWithConfidenceCard storeSettings={storeSettings} />
        </div>
      </section>
      </RevealSection>

      {/* ─── 4. Client Love (Reviews) ─── */}
      {reviews.length > 0 && (
        <RevealSection>
        <section className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10">
          <div className="text-center mb-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#2c2c54]">
              Verified Stories
            </p>
            <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#2c2c54]">
              Loved By Our Patrons
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {reviews.slice(0, 4).map((rev, idx) => {
              const rating = Math.min(5, Math.max(1, Number(rev.review?.rating || 5)));
              const reviewKey = rev._id || `rev-${idx}`;
              const imageUrl = getReviewImageUrl(rev);
              const showImage = Boolean(imageUrl && !brokenReviewImages[reviewKey]);

              return (
                <div
                  key={reviewKey}
                  style={{ '--fc-stagger-delay': `${idx * 70}ms` }}
                  className="fb-stagger-child flex"
                >
                  <article className="group w-full overflow-hidden rounded-2xl border border-[#eceaf6] bg-white shadow-2xs hover:-translate-y-1.5 hover:border-[#2c2c54]/35 hover:shadow-[0_18px_36px_-16px_rgba(36,27,82,0.14)] transition-all duration-300 flex flex-col">
                    {showImage && (
                      <div className="h-44 sm:h-48 w-full shrink-0 overflow-hidden bg-[#f7f6fd] border-b border-[#f0eef9]">
                        <img
                          src={imageUrl}
                          alt={rev.review?.title || rev.customer?.name || 'Customer review'}
                          loading="lazy"
                          onError={() =>
                            setBrokenReviewImages((prev) => ({ ...prev, [reviewKey]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center gap-0.5 text-[#f0b429] transition-transform duration-300 origin-left group-hover:scale-105">
                          {Array.from({ length: rating }).map((_, sIdx) => (
                            <HiStar key={sIdx} className="h-4 w-4" />
                          ))}
                        </div>
                        {rev.review?.title && (
                          <h3 className="text-xs font-semibold text-[#2c2c54] group-hover:text-[#2c2c54] transition-colors">
                            {rev.review.title}
                          </h3>
                        )}
                        <p className="text-xs text-[#5a527a] leading-relaxed line-clamp-3">
                          &ldquo;{rev.review?.comment}&rdquo;
                        </p>
                      </div>
                      <p className="text-[11px] font-semibold text-[#2c2c54]">
                        — {rev.customer?.name || 'Verified Client'}
                      </p>
                    </div>
                  </article>
                </div>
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
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#2c2c54]">
              As Seen On Social
            </p>
            <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#2c2c54]">
              Styled In Real Life
            </h2>
            {storeSettings?.socialMedia?.instagram && (
              <a
                href={storeSettings.socialMedia.instagram}
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-block text-xs font-medium text-[#2c2c54] hover:underline"
              >
                Follow us on Instagram
              </a>
            )}
          </div>

          <div className="flex flex-row overflow-x-auto lg:grid lg:grid-cols-4 gap-5 justify-start lg:justify-items-center pb-2 snap-x snap-mandatory no-scrollbar">
            {instagramPosts.slice(0, 4).map((post, idx) => (
              <div
                key={post._id || idx}
                style={{ '--fc-stagger-delay': `${idx * 75}ms` }}
                className="fb-stagger-child snap-center shrink-0 flex justify-center w-auto lg:w-full"
              >
                <div className="h-[380px] w-[280px] relative overflow-hidden rounded-2xl border border-[#eceaf6] bg-white shadow-2xs hover:-translate-y-1.5 hover:border-[#2c2c54]/40 hover:shadow-[0_18px_36px_-16px_rgba(36,27,82,0.16)] transition-all duration-300">
                  <div className="h-[445px] w-[329px] scale-[0.85] origin-top-left">
                    <InstagramEmbed url={post.url} captioned={false} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
        </RevealSection>
      )}
    </div>
  );
}
