import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import LuxuryDivider from '../../components/common/LuxuryDivider';
import Dropdown from '../../components/common/Dropdown';
import {
  HiOutlineClock,
  HiOutlineArrowRight,
  HiOutlineBookOpen,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
} from 'react-icons/hi';
import { blogsAPI } from '../../../../shared/api/services';
import { useStoreSettings } from '../../contexts/StoreSettingsContext';

// ─── Module-level Persistent Cache ─────────────────────────────────────
// Keeps fetched blog data warm in memory so navigating back is instant (0ms).
const blogCache = {
  allBlogs: null,          // Complete pool of active blogs
  byCategory: new Map(),   // Category key -> blogs array
};

const PAGE_SIZE_OPTIONS = [
  { value: 10, label: '10' },
  { value: 16, label: '16' },
  { value: 25, label: '25' },
];

const getPageNumbers = (current, total) => {
  if (!total || total <= 1) return [1];
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, '...', total];
  }
  if (current >= total - 3) {
    return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, '...', current - 1, current, current + 1, '...', total];
};

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=80';

function getBlogImage(blog) {
  return blog?.image?.url || (typeof blog?.image === 'string' && blog.image) || FALLBACK_IMAGE;
}

function normalizePlainText(raw = '') {
  return String(raw)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function getBlogExcerpt(blog, maxLen = 140) {
  const short = normalizePlainText(blog?.basicInfo?.shortDescription || blog?.shortDescription || '');
  if (short) {
    return short.length > maxLen ? `${short.slice(0, maxLen).trimEnd()}...` : short;
  }

  const plain = normalizePlainText(blog?.basicInfo?.description || blog?.description || '');
  if (!plain) return '';
  return plain.length > maxLen ? `${plain.slice(0, maxLen).trimEnd()}...` : plain;
}

function getBlogTimestamp(blog) {
  const raw =
    blog?.basicInfo?.publishDate ||
    blog?.publishDate ||
    blog?.createdAt ||
    blog?.meta?.createdAt;
  const ts = raw ? new Date(raw).getTime() : 0;
  return Number.isFinite(ts) ? ts : 0;
}

function formatBlogDate(blog) {
  const ts = getBlogTimestamp(blog);
  if (!ts) return '';
  return new Date(ts).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function matchesBlogCategory(blog, categoryKey) {
  if (!categoryKey || categoryKey === 'all') return true;
  const blogCatId = blog?.blogCategory?._id || blog?.blogCategory;
  const blogCatSlug = blog?.blogCategory?.slug;
  const blogCatName = blog?.blogCategory?.name;
  const target = String(categoryKey).toLowerCase();

  return (
    String(blogCatId) === String(categoryKey) ||
    (blogCatSlug && blogCatSlug.toLowerCase() === target) ||
    (blogCatName && blogCatName.toLowerCase() === target)
  );
}

export default function BlogList() {
  const { brandName } = useStoreSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('blogCategory') || searchParams.get('category') || 'all';
  const searchQuery = searchParams.get('search') || '';
  const pageParam = Math.max(1, Number(searchParams.get('page')) || 1);
  const limitParam = Number(searchParams.get('limit')) || 10;
  const limit = PAGE_SIZE_OPTIONS.some((o) => o.value === limitParam) ? limitParam : 10;

  const storiesSectionRef = useRef(null);
  const activeFetchAbortRef = useRef(null);

  // Initialize state with in-memory cache if available
  const [blogs, setBlogs] = useState(() => blogCache.allBlogs || []);
  const [initialLoading, setInitialLoading] = useState(
    () => !blogCache.allBlogs && !blogCache.byCategory.has(activeCategory)
  );

  // ─── SWR Data Fetching: Instant local reflection + background sync ───
  useEffect(() => {
    let current = true;

    const hasCategoryCached = blogCache.byCategory.has(activeCategory);
    const hasAllCached = Boolean(blogCache.allBlogs && blogCache.allBlogs.length > 0);

    if (hasCategoryCached) {
      setBlogs(blogCache.byCategory.get(activeCategory));
      setInitialLoading(false);
    } else if (hasAllCached) {
      setBlogs(blogCache.allBlogs);
      setInitialLoading(false);
    } else {
      setInitialLoading(true);
    }

    if (activeFetchAbortRef.current) {
      activeFetchAbortRef.current.abort();
    }
    const abortController = new AbortController();
    activeFetchAbortRef.current = abortController;

    const params = {
      status: 'active',
      limit: 100,
    };
    if (activeCategory && activeCategory !== 'all') {
      params.blogCategory = activeCategory;
    }

    blogsAPI
      .getAll(params, { signal: abortController.signal })
      .then((blogsRes) => {
        if (!current) return;
        const freshBlogs = blogsRes.data?.data || [];

        if (activeCategory === 'all') {
          blogCache.allBlogs = freshBlogs;
          setBlogs(freshBlogs);
        } else {
          blogCache.byCategory.set(activeCategory, freshBlogs);
          if (!blogCache.allBlogs) {
            blogCache.allBlogs = freshBlogs;
          } else {
            const existingIds = new Set(blogCache.allBlogs.map((b) => String(b._id)));
            const newItems = freshBlogs.filter((b) => !existingIds.has(String(b._id)));
            if (newItems.length > 0) {
              blogCache.allBlogs = [...blogCache.allBlogs, ...newItems];
            }
          }
          setBlogs(blogCache.allBlogs || freshBlogs);
        }
      })
      .catch((err) => {
        if (err?.name !== 'CanceledError' && err?.name !== 'AbortError' && err?.code !== 'ERR_CANCELED') {
          console.error('Failed to load blogs:', err);
        }
      })
      .finally(() => {
        if (current) {
          setInitialLoading(false);
        }
      });

    return () => {
      current = false;
      abortController.abort();
    };
  }, [activeCategory]);

  // ─── Filter, Sort & Paginate ────────────────────────────────────────
  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = blogs.filter((blog) => {
      if (!matchesBlogCategory(blog, activeCategory)) return false;
      if (!q) return true;

      const blogTitle = (blog.basicInfo?.title || blog.title || '').toLowerCase();
      const blogDesc = (blog.basicInfo?.description || blog.description || '').toLowerCase();
      const blogShortDesc = (blog.basicInfo?.shortDescription || blog.shortDescription || '').toLowerCase();
      const catName = (blog.blogCategory?.name || '').toLowerCase();

      return (
        blogTitle.includes(q) ||
        blogShortDesc.includes(q) ||
        blogDesc.includes(q) ||
        catName.includes(q)
      );
    });

    return [...filtered].sort((a, b) => getBlogTimestamp(b) - getBlogTimestamp(a));
  }, [blogs, activeCategory, searchQuery]);

  const activeCategoryName = useMemo(() => {
    if (activeCategory === 'all') return 'All Stories';
    const match = filteredBlogs[0]?.blogCategory?.name;
    return match || activeCategory;
  }, [filteredBlogs, activeCategory]);

  const totalDocs = filteredBlogs.length;
  const totalPages = Math.max(1, Math.ceil(totalDocs / limit));
  const page = Math.min(pageParam, totalPages);

  const paginatedBlogs = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredBlogs.slice(start, start + limit);
  }, [filteredBlogs, page, limit]);

  const showFeaturedLayout =
    page === 1 && activeCategory === 'all' && !searchQuery.trim() && paginatedBlogs.length >= 2;
  const featuredBlog = showFeaturedLayout ? paginatedBlogs[0] : null;
  const gridBlogs = showFeaturedLayout ? paginatedBlogs.slice(1) : paginatedBlogs;

  const goToPage = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    const nextParams = new URLSearchParams(searchParams);
    if (newPage <= 1) {
      nextParams.delete('page');
    } else {
      nextParams.set('page', String(newPage));
    }
    setSearchParams(nextParams, { replace: false });

    if (storiesSectionRef.current) {
      const navbar = document.querySelector('header');
      const navHeight = navbar ? navbar.offsetHeight : 120;
      const top = Math.max(0, storiesSectionRef.current.getBoundingClientRect().top + window.scrollY - (navHeight + 16));
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  const handleLimitChange = (nextLimit) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('limit', String(nextLimit));
    nextParams.delete('page');
    setSearchParams(nextParams, { replace: true });
  };

  const handleClearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] text-stone-900 pb-20">
      <SEO
        title={
          activeCategory && activeCategory !== 'all'
            ? `${activeCategoryName} Articles | Jewellery Journal`
            : 'Jewellery Journal & Guides'
        }
        description={`Explore fine jewellery styling tips, gemstone care guides, lab-grown diamond education, and artisan craftsmanship stories from ${brandName}.`}
        keywords={`jewellery blog, diamond guide, gold jewellery care, jewellery styling, ${brandName.toLowerCase()} journal`}
        type="website"
      />

      {/* ─── Compact Editorial Hero ─── */}
      <section
        style={{
          backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #1c1917) 90%, #0c0a09)',
          color: 'var(--btn-primary-text, #ffffff)',
          borderColor: 'color-mix(in srgb, var(--btn-primary-text, #ffffff) 12%, transparent)',
        }}
        className="relative py-10 sm:py-12 px-4 overflow-hidden border-b"
      >
        <div
          style={{
            backgroundImage: 'radial-gradient(var(--storefront-nav-accent, #d2b18a) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
          className="absolute inset-0 opacity-15"
        />
        <div
          style={{
            background:
              'radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--storefront-nav-accent, #d2b18a) 18%, transparent), transparent 68%)',
          }}
          className="absolute inset-0 pointer-events-none"
        />

        <div className="relative max-w-3xl mx-auto text-center">
          <p
            style={{ color: 'var(--storefront-nav-accent, #d2b18a)' }}
            className="text-[11px] sm:text-xs uppercase tracking-[0.28em] font-medium"
          >
            Editorial &amp; Insights
          </p>

          <h1 className="mt-2 text-3xl sm:text-4xl lg:text-[42px] font-serif font-normal tracking-tight leading-tight">
            The {brandName} Journal
          </h1>

          <LuxuryDivider
            className="mt-2.5"
            color="var(--storefront-nav-accent, #d2b18a)"
            lineWidth="w-12 sm:w-16"
            starSize="w-3 h-3"
          />

          <p className="mt-2.5 opacity-85 text-xs sm:text-sm max-w-lg mx-auto font-normal leading-relaxed">
            Stories behind our rare gems, diamond curation guides, care rituals, and timeless jewellery styling.
          </p>
        </div>
      </section>

      {/* ─── Main Content Area ─── */}
      <main ref={storiesSectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 min-h-[480px]">
        {initialLoading ? (
          /* Luxury Shimmer Skeleton Layout */
          <div className="space-y-8 animate-pulse">
            <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 h-64 sm:h-80 bg-stone-200/70" />
              <div className="lg:col-span-5 p-8 space-y-4 flex flex-col justify-center">
                <div className="h-3 w-28 bg-stone-200/70 rounded-full" />
                <div className="h-7 w-4/5 bg-stone-200/80 rounded-md" />
                <div className="space-y-2">
                  <div className="h-3.5 w-full bg-stone-100 rounded" />
                  <div className="h-3.5 w-5/6 bg-stone-100 rounded" />
                </div>
                <div className="h-9 w-36 bg-stone-200/70 rounded-full mt-2" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden flex flex-col"
                >
                  <div className="h-52 sm:h-56 bg-stone-200/70" />
                  <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="h-3 w-28 bg-stone-200/70 rounded-full" />
                      <div className="h-5 w-3/4 bg-stone-200/80 rounded-md" />
                      <div className="h-3 w-full bg-stone-100 rounded" />
                      <div className="h-3 w-5/6 bg-stone-100 rounded" />
                    </div>
                    <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                      <div className="h-3 w-20 bg-stone-100 rounded" />
                      <div className="h-3 w-14 bg-stone-200/60 rounded" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : filteredBlogs.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-stone-200/80 p-8 max-w-lg mx-auto space-y-3 animate-fadeIn shadow-2xs">
            <div
              style={{
                backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 10%, white)',
                color: 'var(--btn-primary-bg, #8b6f4e)',
              }}
              className="w-12 h-12 rounded-full flex items-center justify-center mx-auto"
            >
              <HiOutlineBookOpen className="w-6 h-6" />
            </div>
            <p className="text-xl font-serif text-stone-900">No Matching Stories</p>
            <p className="text-xs sm:text-sm text-stone-500 max-w-sm mx-auto leading-relaxed">
              We couldn&apos;t find any journal articles matching your current filter. Try exploring all our stories instead.
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              style={{
                backgroundColor: 'var(--btn-primary-bg, #1c1917)',
                color: 'var(--btn-primary-text, #ffffff)',
              }}
              className="mt-2 px-5 py-2 text-xs font-semibold rounded-full hover:opacity-90 transition-opacity cursor-pointer"
            >
              View All Articles
            </button>
          </div>
        ) : (
          <div key={`${activeCategory}-${page}-${limit}`} className="animate-fadeIn space-y-9">
            {/* ─── Featured Editorial Showcase Card ─── */}
            {featuredBlog && (
              <article className="group bg-white rounded-2xl border border-stone-200/80 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 grid grid-cols-1 lg:grid-cols-12">
                <Link
                  to={`/blog/${featuredBlog.basicInfo?.slug || featuredBlog.slug || featuredBlog._id}`}
                  className="relative lg:col-span-7 h-[240px] sm:h-[300px] lg:h-[340px] overflow-hidden bg-[#f8f6f2] p-3 flex items-center justify-center"
                >
                  <img
                    src={getBlogImage(featuredBlog)}
                    alt={featuredBlog.basicInfo?.title || featuredBlog.title || 'Featured journal story'}
                    className="w-full h-full object-contain rounded-xl group-hover:scale-[1.03] transition-transform duration-700"
                  />
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    <span
                      style={{
                        backgroundColor: 'var(--btn-primary-bg, #1c1917)',
                        color: 'var(--btn-primary-text, #ffffff)',
                      }}
                      className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest rounded-full shadow-sm"
                    >
                      Featured Story
                    </span>
                    <span className="px-3 py-1 bg-white/95 backdrop-blur-md text-stone-800 text-[10px] font-semibold uppercase tracking-wider rounded-full shadow-sm border border-stone-200/70">
                      {featuredBlog.blogCategory?.name || 'Journal'}
                    </span>
                  </div>
                </Link>

                <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
                  <div className="space-y-3.5">
                    <div className="flex items-center gap-2.5 text-xs text-stone-500 font-medium">
                      <span className="inline-flex items-center gap-1">
                        <HiOutlineClock className="w-3.5 h-3.5 text-stone-400" />
                        {featuredBlog.basicInfo?.readTime || featuredBlog.readTime || '4 min read'}
                      </span>
                      {formatBlogDate(featuredBlog) && (
                        <>
                          <span className="text-stone-300">•</span>
                          <span>{formatBlogDate(featuredBlog)}</span>
                        </>
                      )}
                    </div>

                    <h2 className="font-serif text-2xl sm:text-3xl font-normal text-stone-900 group-hover:text-[var(--btn-primary-bg,#8b6f4e)] transition-colors leading-snug">
                      <Link
                        to={`/blog/${featuredBlog.basicInfo?.slug || featuredBlog.slug || featuredBlog._id}`}
                      >
                        {featuredBlog.basicInfo?.title || featuredBlog.title}
                      </Link>
                    </h2>

                    <p className="text-stone-600 text-sm font-normal leading-relaxed line-clamp-4">
                      {getBlogExcerpt(featuredBlog, 210)}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-stone-100 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        style={{
                          backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 12%, white)',
                          color: 'var(--btn-primary-bg, #8b6f4e)',
                        }}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold uppercase shrink-0"
                      >
                        {(featuredBlog.basicInfo?.author || featuredBlog.author || brandName).charAt(0)}
                      </span>
                      <span className="text-xs text-stone-600 font-medium truncate">
                        {featuredBlog.basicInfo?.author || featuredBlog.author || brandName}
                      </span>
                    </div>

                    <Link
                      to={`/blog/${featuredBlog.basicInfo?.slug || featuredBlog.slug || featuredBlog._id}`}
                      style={{
                        backgroundColor: 'var(--btn-primary-bg, #1c1917)',
                        color: 'var(--btn-primary-text, #ffffff)',
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold hover:opacity-90 transition-opacity shrink-0"
                    >
                      <span>Read Story</span>
                      <HiOutlineArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </div>
              </article>
            )}

            {/* ─── Grid of Articles ─── */}
            {gridBlogs.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                {gridBlogs.map((blog) => {
                  const title = blog.basicInfo?.title || blog.title || '';
                  const slug = blog.basicInfo?.slug || blog.slug || blog._id;
                  const shortDesc = getBlogExcerpt(blog, 130);
                  const formattedDate = formatBlogDate(blog);

                  return (
                    <article
                      key={blog._id}
                      className="group bg-white rounded-2xl border border-stone-200/85 overflow-hidden shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 flex flex-col"
                    >
                      {/* Thumbnail */}
                      <Link
                        to={`/blog/${slug}`}
                        className="relative block h-52 sm:h-56 overflow-hidden bg-[#f8f6f2] p-2.5 shrink-0"
                      >
                        <img
                          src={getBlogImage(blog)}
                          alt={title}
                          className="w-full h-full object-contain rounded-xl group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                        <div className="absolute top-3 left-3">
                          <span
                            style={{
                              color: 'var(--btn-primary-bg, #8b6f4e)',
                              borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 26%, #d6d3d1)',
                            }}
                            className="px-2.5 py-1 bg-white/95 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider rounded-full shadow-xs border"
                          >
                            {blog.blogCategory?.name || 'Journal'}
                          </span>
                        </div>
                      </Link>

                      {/* Body */}
                      <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-2 text-[11px] text-stone-500 font-medium">
                            <span className="flex items-center gap-1">
                              <HiOutlineClock className="w-3.5 h-3.5 text-stone-400" />
                              {blog.basicInfo?.readTime || blog.readTime || '3 min read'}
                            </span>
                            {formattedDate && (
                              <>
                                <span className="text-stone-300">•</span>
                                <span>{formattedDate}</span>
                              </>
                            )}
                          </div>

                          <h3 className="font-serif font-semibold text-lg text-stone-900 group-hover:text-[var(--btn-primary-bg,#8b6f4e)] transition-colors leading-snug line-clamp-2">
                            <Link to={`/blog/${slug}`}>{title}</Link>
                          </h3>

                          {shortDesc && (
                            <p className="text-stone-600 text-[13px] font-normal leading-relaxed line-clamp-3">
                              {shortDesc}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-end">
                          <Link
                            to={`/blog/${slug}`}
                            style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                            className="inline-flex items-center gap-1 text-xs font-semibold shrink-0 group-hover:gap-1.5 transition-all"
                          >
                            <span>Read</span>
                            <HiOutlineArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── Pagination Controls (Bottom) ─── */}
        {!initialLoading && totalDocs > 0 && (
          <nav
            aria-label="Journal pagination"
            className="mt-12 pt-8 border-t border-stone-200/80"
          >
            {/* Desktop View */}
            <div className="hidden sm:flex items-center justify-between gap-4">
              <div className="text-xs sm:text-sm text-stone-500 lining-nums">
                Showing{' '}
                <span className="font-semibold text-stone-900">
                  {Math.min((page - 1) * limit + 1, totalDocs)}
                </span>
                {' '}–{' '}
                <span className="font-semibold text-stone-900">
                  {Math.min(page * limit, totalDocs)}
                </span>
                {' '}of{' '}
                <span className="font-semibold text-stone-900">
                  {totalDocs}
                </span>
                {' '}{totalDocs === 1 ? 'story' : 'stories'}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => goToPage(page - 1)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 pagination-theme-btn disabled:opacity-40 disabled:hover:bg-white disabled:hover:border-stone-200 disabled:hover:text-stone-700 disabled:cursor-not-allowed transition-all duration-150 cursor-pointer shadow-2xs"
                  aria-label="Previous page"
                  title="Previous page"
                >
                  <HiOutlineChevronLeft className="w-4 h-4" />
                </button>

                {getPageNumbers(page, totalPages).map((pageNum, idx) => {
                  if (pageNum === '...') {
                    return (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-2 py-1 text-xs sm:text-sm text-stone-400 select-none"
                      >
                        …
                      </span>
                    );
                  }
                  const isActive = pageNum === page;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => goToPage(pageNum)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`min-w-[36px] h-9 px-3 flex items-center justify-center text-xs sm:text-sm font-medium rounded-lg transition-all duration-150 cursor-pointer ${
                        isActive
                          ? 'btn-theme-primary border border-transparent shadow-2xs font-semibold'
                          : 'bg-white text-stone-700 border border-stone-200 pagination-theme-btn'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => goToPage(page + 1)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 pagination-theme-btn disabled:opacity-40 disabled:hover:bg-white disabled:hover:border-stone-200 disabled:hover:text-stone-700 disabled:cursor-not-allowed transition-all duration-150 cursor-pointer shadow-2xs"
                  aria-label="Next page"
                  title="Next page"
                >
                  <HiOutlineChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-stone-500 font-medium">
                <span>Show:</span>
                <Dropdown
                  value={limit}
                  onChange={handleLimitChange}
                  options={PAGE_SIZE_OPTIONS}
                  size="sm"
                  direction="up"
                  className="w-20 text-xs"
                  menuClassName="min-w-[5rem]"
                  showDivider={false}
                />
              </div>
            </div>

            {/* Mobile View */}
            <div className="flex sm:hidden flex-col items-center w-full gap-3">
              <div className="flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => goToPage(page - 1)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 pagination-theme-btn disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-2xs"
                  aria-label="Previous page"
                >
                  <HiOutlineChevronLeft className="w-4 h-4" />
                </button>

                {getPageNumbers(page, totalPages).map((pageNum, idx) => {
                  if (pageNum === '...') {
                    return (
                      <span
                        key={`ellipsis-m-${idx}`}
                        className="px-1 text-xs text-stone-400 select-none"
                      >
                        …
                      </span>
                    );
                  }
                  const isActive = pageNum === page;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => goToPage(pageNum)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`min-w-[36px] h-9 px-3 flex items-center justify-center text-xs font-semibold rounded-lg transition-all ${
                        isActive
                          ? 'btn-theme-primary border border-transparent shadow-xs'
                          : 'bg-white text-stone-700 border border-stone-200 active:bg-[#FAF7F2]'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => goToPage(page + 1)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 pagination-theme-btn disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-2xs"
                  aria-label="Next page"
                >
                  <HiOutlineChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between w-full pt-3 border-t border-stone-100 text-[11px] text-stone-500 lining-nums">
                <div>
                  Showing{' '}
                  <span className="font-semibold text-stone-800">
                    {Math.min((page - 1) * limit + 1, totalDocs)}–{Math.min(page * limit, totalDocs)}
                  </span>
                  {' '}of{' '}
                  <span className="font-semibold text-stone-800">
                    {totalDocs}
                  </span>
                  {' '}{totalDocs === 1 ? 'story' : 'stories'}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-stone-400">Show:</span>
                  <Dropdown
                    value={limit}
                    onChange={handleLimitChange}
                    options={PAGE_SIZE_OPTIONS}
                    size="sm"
                    direction="up"
                    className="w-16 text-xs"
                    menuClassName="min-w-[4.5rem]"
                    showDivider={false}
                  />
                </div>
              </div>
            </div>
          </nav>
        )}
      </main>
    </div>
  );
}
