import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import LuxuryDivider from '../../components/common/LuxuryDivider';
import {
  HiOutlineClock,
  HiOutlineTag,
  HiOutlineArrowLeft,
  HiOutlineArrowRight,
  HiOutlineEye,
  HiOutlineChevronRight,
  HiOutlineLink,
  HiOutlineHome,
} from 'react-icons/hi';
import {
  FaFacebookF,
  FaPinterestP,
  FaLinkedinIn,
  FaWhatsapp,
} from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';
import toast from 'react-hot-toast';
import { blogsAPI } from '../../../../shared/api/services';
import { useStoreSettings } from '../../contexts/StoreSettingsContext';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=80';

export default function BlogDetail() {
  const { slug } = useParams();
  const { brandName } = useStoreSettings();
  const [blog, setBlog] = useState(null);
  const [recentBlogs, setRecentBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [readProgress, setReadProgress] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    blogsAPI
      .getBySlug(slug)
      .then((res) => {
        if (!current) return;
        setBlog(res.data?.data);
      })
      .catch((err) => {
        if (!current) return;
        console.error('Failed to load article:', err);
        setError('Article not found or has been moved.');
      })
      .finally(() => {
        if (current) setLoading(false);
      });

    // Also fetch recent blogs for the footer recommendation
    blogsAPI
      .getRecent(4)
      .then((res) => {
        if (!current) return;
        const items = res.data?.data || [];
        setRecentBlogs(
          items
            .filter((b) => (b.basicInfo?.slug || b.slug) !== slug)
            .slice(0, 3)
        );
      })
      .catch(() => {});

    return () => {
      current = false;
    };
  }, [slug]);

  // Subtle reading progress indicator
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareTitle = blog?.basicInfo?.title || blog?.title || '';

  const handleShareFacebook = () => {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareTwitter = () => {
    window.open(
      `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareTitle)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleSharePinterest = () => {
    const media = blog?.image?.url ? `&media=${encodeURIComponent(blog.image.url)}` : '';
    window.open(
      `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(shareUrl)}&description=${encodeURIComponent(shareTitle)}${media}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareLinkedIn = () => {
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(`Read "${shareTitle}" on ${brandName}: ${shareUrl}`);
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const handleCopyLink = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl);
      toast.success('Article link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf8f5] pb-20">
        <div className="border-b border-stone-200/80 bg-white">
          <div className="max-w-4xl mx-auto px-4 py-3">
            <div className="h-3.5 w-60 bg-stone-200/80 rounded animate-pulse" />
          </div>
        </div>
        <div className="max-w-3xl mx-auto px-4 pt-10 space-y-6 animate-pulse">
          <div className="h-6 w-32 bg-stone-200/80 rounded-full mx-auto" />
          <div className="h-10 w-5/6 bg-stone-200/90 rounded-md mx-auto" />
          <div className="h-4 w-56 bg-stone-200/70 rounded mx-auto" />
          <div className="aspect-[16/9] w-full bg-stone-200/80 rounded-2xl" />
          <div className="space-y-3 pt-4">
            <div className="h-4 w-full bg-stone-200/70 rounded" />
            <div className="h-4 w-11/12 bg-stone-200/70 rounded" />
            <div className="h-4 w-4/5 bg-stone-200/70 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="min-h-screen bg-[#faf8f5] flex items-center justify-center py-20 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-stone-200 text-center space-y-4 shadow-sm">
          <h2 className="text-2xl font-serif font-semibold text-stone-900">Article Unavailable</h2>
          <p className="text-xs text-stone-500 leading-relaxed">
            {error || 'This article could not be loaded.'}
          </p>
          <Link
            to="/blog"
            style={{
              backgroundColor: 'var(--btn-primary-bg, #1c1917)',
              color: 'var(--btn-primary-text, #ffffff)',
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-full hover:opacity-90 transition-opacity"
          >
            <HiOutlineArrowLeft className="w-4 h-4" />
            <span>Return to Journal</span>
          </Link>
        </div>
      </div>
    );
  }

  const categoryName = blog.blogCategory?.name || 'Editorial';
  const categoryFilterKey =
    blog.blogCategory?._id || blog.blogCategory?.slug || categoryName || '';
  const imageUrl = blog.image?.url || (typeof blog.image === 'string' ? blog.image : '');
  const title = blog.basicInfo?.title || blog.title || '';
  const description = blog.basicInfo?.description || blog.description || '';
  const shortDescription = blog.basicInfo?.shortDescription || blog.shortDescription || '';
  const authorName = blog.basicInfo?.author || blog.author || `${brandName} Editorial`;
  const readTime = blog.basicInfo?.readTime || blog.readTime || '3 min read';
  const publishDate =
    blog.basicInfo?.publishDate || blog.publishDate || blog.createdAt || blog.meta?.createdAt
      ? new Date(
          blog.basicInfo?.publishDate || blog.publishDate || blog.createdAt || blog.meta.createdAt
        ).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : '';

  const seoTitle = blog.seo?.metaTitle || title || 'Jewellery Journal';
  const seoDescription =
    blog.seo?.metaDescription ||
    shortDescription ||
    (description ? description.slice(0, 160).replace(/<[^>]*>/g, '').trim() : '') ||
    'Read our latest jewellery insights, styling guides, and gemstone care tips.';
  const seoKeywords =
    (Array.isArray(blog.seo?.metaKeywords) ? blog.seo.metaKeywords.join(', ') : blog.seo?.metaKeywords) ||
    categoryName ||
    '';
  const canonicalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/blog/${blog.basicInfo?.slug || blog.slug || slug}`
      : undefined;

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: seoTitle,
    description: seoDescription,
    image: imageUrl ? [imageUrl] : undefined,
    datePublished:
      blog.basicInfo?.publishDate || blog.publishDate || blog.createdAt || blog.meta?.createdAt,
    dateModified: blog.updatedAt || blog.meta?.updatedAt,
    author: {
      '@type': 'Person',
      name: authorName,
    },
    publisher: {
      '@type': 'Organization',
      name: brandName,
      logo: {
        '@type': 'ImageObject',
        url: typeof window !== 'undefined' ? `${window.location.origin}/logo.svg` : '',
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
  };

  const shareButtons = [
    {
      label: 'Share on Facebook',
      onClick: handleShareFacebook,
      icon: <FaFacebookF className="w-3.5 h-3.5 transition-transform group-hover:scale-110" />,
    },
    {
      label: 'Share on X (Twitter)',
      onClick: handleShareTwitter,
      icon: <FaXTwitter className="w-3.5 h-3.5 transition-transform group-hover:scale-110" />,
    },
    {
      label: 'Share on Pinterest',
      onClick: handleSharePinterest,
      icon: <FaPinterestP className="w-3.5 h-3.5 transition-transform group-hover:scale-110" />,
    },
    {
      label: 'Share on LinkedIn',
      onClick: handleShareLinkedIn,
      icon: <FaLinkedinIn className="w-3.5 h-3.5 transition-transform group-hover:scale-110" />,
    },
    {
      label: 'Share on WhatsApp',
      onClick: handleShareWhatsApp,
      isWhatsApp: true,
      icon: <FaWhatsapp className="w-4 h-4 transition-transform group-hover:scale-110" />,
    },
    {
      label: 'Copy Article Link',
      onClick: handleCopyLink,
      icon: <HiOutlineLink className="w-3.5 h-3.5 transition-transform group-hover:scale-110" />,
    },
  ];

  return (
    <article className="min-h-screen bg-[#faf8f5] text-stone-900 pb-20">
      <SEO
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        image={imageUrl}
        type="article"
        canonical={canonicalUrl}
        schema={blogSchema}
      />

      {/* ─── Top Reading Progress Line ─── */}
      <div className="fixed top-0 left-0 right-0 h-[3px] z-50 bg-transparent pointer-events-none">
        <div
          style={{
            width: `${readProgress}%`,
            backgroundColor: 'var(--btn-primary-bg, #8b6f4e)',
          }}
          className="h-full transition-[width] duration-150 ease-out"
        />
      </div>

      {/* ─── Breadcrumb Navigation ─── */}
      <div className="border-b border-stone-200/80 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-1.5 text-xs text-stone-500 font-medium overflow-x-auto whitespace-nowrap">
          <Link to="/" className="inline-flex items-center gap-1 hover:text-stone-900 transition-colors shrink-0">
            <HiOutlineHome className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
          <HiOutlineChevronRight className="w-3 h-3 text-stone-300 shrink-0" />
          <Link to="/blog" className="hover:text-stone-900 transition-colors shrink-0">
            {brandName} Journal
          </Link>
          {categoryFilterKey && (
            <>
              <HiOutlineChevronRight className="w-3 h-3 text-stone-300 shrink-0" />
              <Link
                to={`/blog?blogCategory=${encodeURIComponent(categoryFilterKey)}`}
                className="hover:text-stone-900 transition-colors shrink-0"
              >
                {categoryName}
              </Link>
            </>
          )}
          <HiOutlineChevronRight className="w-3 h-3 text-stone-300 shrink-0" />
          <span className="text-stone-800 truncate max-w-[220px] sm:max-w-xs">{title}</span>
        </div>
      </div>

      {/* ─── Article Header ─── */}
      <header className="max-w-3xl mx-auto px-4 sm:px-6 pt-9 sm:pt-11 pb-6 text-center space-y-4">
        {categoryFilterKey && (
          <Link
            to={`/blog?blogCategory=${encodeURIComponent(categoryFilterKey)}`}
            style={{
              backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 10%, white)',
              color: 'var(--btn-primary-bg, #8b6f4e)',
              borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 25%, white)',
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest border hover:opacity-85 transition-opacity"
          >
            <HiOutlineTag className="w-3.5 h-3.5" />
            <span>{categoryName}</span>
          </Link>
        )}

        <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-serif font-normal text-stone-950 tracking-tight leading-[1.2] max-w-3xl mx-auto">
          {title}
        </h1>

        <LuxuryDivider className="pt-1" lineWidth="w-12 sm:w-16" starSize="w-3 h-3" />

        {/* Editorial Byline & Meta */}
        <div className="pt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs sm:text-[13px] text-stone-500">
          <div className="inline-flex items-center gap-2">
            <span
              style={{
                backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 12%, white)',
                color: 'var(--btn-primary-bg, #8b6f4e)',
              }}
              className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold uppercase shrink-0"
            >
              {authorName.charAt(0)}
            </span>
            <span className="font-semibold text-stone-800 tracking-tight">{authorName}</span>
          </div>

          {publishDate && (
            <>
              <span className="text-stone-300 select-none">•</span>
              <span>{publishDate}</span>
            </>
          )}

          <span className="text-stone-300 select-none">•</span>
          <span className="inline-flex items-center gap-1 text-stone-600">
            <HiOutlineClock
              style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
              className="w-3.5 h-3.5 shrink-0"
            />
            <span>{readTime}</span>
          </span>

          {(blog.basicInfo?.views ?? 0) > 0 && (
            <>
              <span className="text-stone-300 select-none">•</span>
              <span className="inline-flex items-center gap-1 text-stone-400">
                <HiOutlineEye className="w-3.5 h-3.5 shrink-0" />
                <span>{blog.basicInfo?.views ?? 0} views</span>
              </span>
            </>
          )}
        </div>
      </header>

      {/* ─── Featured Hero Image ─── */}
      {imageUrl && (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 mb-8">
          <div className="relative w-full h-[260px] sm:h-[340px] md:h-[380px] rounded-2xl overflow-hidden shadow-xs border border-stone-200/80 bg-[#f8f6f2] flex items-center justify-center p-2 sm:p-3">
            <img
              src={imageUrl}
              alt={blog.image?.alt || title}
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
        </div>
      )}

      {/* ─── Main Article Reading Card & Unified Footer ─── */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs p-6 sm:p-9 lg:p-10">
          {/* Lead Excerpt */}
          {shortDescription && (
            <div
              style={{
                backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 6%, white)',
                borderColor: 'var(--btn-primary-bg, #8b6f4e)',
              }}
              className="px-5 py-4 mb-6 rounded-xl border-l-4 text-[15px] sm:text-lg font-serif italic text-stone-800 leading-relaxed"
            >
              &ldquo;{shortDescription}&rdquo;
            </div>
          )}

          {/* Rich HTML Body */}
          <div
            className="prose prose-stone max-w-none text-stone-800 leading-relaxed text-[15px] sm:text-[16px] font-sans article-body"
            dangerouslySetInnerHTML={{ __html: description }}
          />
        </div>

        {/* ─── Unified Article Footer (Tags + Share + Back to Journal) ─── */}
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs p-5 sm:p-6 space-y-5">
          {/* Tags Row */}
          {Array.isArray(blog.tags) && blog.tags.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap pb-5 border-b border-stone-100">
              <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-[0.16em] mr-1">
                Topics
              </span>
              {blog.tags.map((tag, idx) => {
                const label = typeof tag === 'string' ? tag.trim() : String(tag || '').trim();
                if (!label) return null;
                return (
                  <Link
                    key={idx}
                    to={`/blog?search=${encodeURIComponent(label)}`}
                    className="px-3 py-1 rounded-full bg-[#faf8f5] border border-stone-200/90 text-stone-700 text-xs font-medium hover:border-[var(--btn-primary-bg,#8b6f4e)] hover:text-[var(--btn-primary-bg,#8b6f4e)] transition-colors"
                  >
                    #{label}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Share & Back Navigation Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center flex-wrap gap-2.5">
              <span className="text-[11px] uppercase tracking-[0.18em] font-semibold text-stone-500 mr-1">
                Share Story
              </span>
              <div className="flex items-center gap-2">
                {shareButtons.map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={btn.onClick}
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-stone-200 bg-[#faf8f5] text-stone-600 flex items-center justify-center transition-all cursor-pointer group ${
                      btn.isWhatsApp
                        ? 'hover:border-[#25D366] hover:text-[#25D366] hover:bg-[#f0faf3]'
                        : 'hover:border-[var(--btn-primary-bg,#8b6f4e)] hover:text-[var(--btn-primary-bg,#8b6f4e)] hover:bg-[color-mix(in_srgb,var(--btn-primary-bg,#8b6f4e)_8%,white)]'
                    }`}
                    title={btn.label}
                    aria-label={btn.label}
                  >
                    {btn.icon}
                  </button>
                ))}
              </div>
            </div>

            <Link
              to="/blog"
              style={{
                borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 35%, #d6d3d1)',
                color: 'var(--btn-primary-bg, #1c1917)',
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border bg-[#faf8f5] text-xs font-semibold tracking-wide hover:bg-stone-100/80 transition-colors shrink-0"
            >
              <HiOutlineArrowLeft className="w-3.5 h-3.5" />
              <span>All Journal Stories</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ─── Related Articles Section ─── */}
      {recentBlogs.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 border-t border-stone-200/80 mt-14">
          <div className="text-center max-w-xl mx-auto mb-9 space-y-2">
            <p
              style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
              className="text-[11px] uppercase tracking-[0.25em] font-semibold"
            >
              More from {brandName}
            </p>
            <h2 className="text-2xl sm:text-3xl font-serif font-normal text-stone-900">
              Related Editorial Stories
            </h2>
            <LuxuryDivider className="pt-1" lineWidth="w-12 sm:w-16" starSize="w-3 h-3" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {recentBlogs.map((item) => {
              const itemSlug = item.basicInfo?.slug || item.slug || item._id;
              const itemTitle = item.basicInfo?.title || item.title;
              const itemAuthor = item.basicInfo?.author || item.author || brandName;

              return (
                <article
                  key={item._id}
                  className="group bg-white rounded-2xl border border-stone-200/85 overflow-hidden shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 flex flex-col"
                >
                  <Link
                    to={`/blog/${itemSlug}`}
                    className="relative block h-48 sm:h-52 overflow-hidden bg-[#f8f6f2] p-2 shrink-0"
                  >
                    <img
                      src={item.image?.url || item.image || FALLBACK_IMAGE}
                      alt={itemTitle}
                      className="w-full h-full object-contain rounded-xl group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute top-3 left-3">
                      <span
                        style={{
                          color: 'var(--btn-primary-bg, #8b6f4e)',
                          borderColor:
                            'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 26%, #d6d3d1)',
                        }}
                        className="px-2.5 py-1 bg-white/95 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider rounded-full shadow-xs border"
                      >
                        {item.blogCategory?.name || 'Journal'}
                      </span>
                    </div>
                  </Link>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] text-stone-500 font-medium">
                        <HiOutlineClock className="w-3.5 h-3.5 text-stone-400" />
                        <span>{item.basicInfo?.readTime || item.readTime || '3 min read'}</span>
                      </div>
                      <h3 className="font-serif font-semibold text-base sm:text-lg text-stone-900 group-hover:text-[var(--btn-primary-bg,#8b6f4e)] transition-colors leading-snug line-clamp-2">
                        <Link to={`/blog/${itemSlug}`}>{itemTitle}</Link>
                      </h3>
                    </div>

                    <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-stone-500 truncate">{itemAuthor}</span>
                      <Link
                        to={`/blog/${itemSlug}`}
                        style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                        className="inline-flex items-center gap-1 text-xs font-semibold shrink-0 group-hover:gap-1.5 transition-all"
                      >
                        <span>Read Story</span>
                        <HiOutlineArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Embedded CSS for styled HTML content */}
      <style>{`
        .article-body > :first-child {
          margin-top: 0;
        }
        .article-body > :last-child {
          margin-bottom: 0;
        }
        .article-body h1 {
          font-size: 1.75rem;
          font-weight: 600;
          color: #1c1917;
          margin-top: 2rem;
          margin-bottom: 0.75rem;
          font-family: var(--jewel-heading-font, Georgia, serif);
          line-height: 1.25;
        }
        .article-body h2 {
          font-size: 1.45rem;
          font-weight: 600;
          color: #1c1917;
          margin-top: 1.75rem;
          margin-bottom: 0.65rem;
          font-family: var(--jewel-heading-font, Georgia, serif);
          line-height: 1.3;
        }
        .article-body h3 {
          font-size: 1.2rem;
          font-weight: 600;
          color: #1c1917;
          margin-top: 1.5rem;
          margin-bottom: 0.5rem;
          font-family: var(--jewel-heading-font, Georgia, serif);
          line-height: 1.35;
        }
        .article-body p {
          margin-top: 0.9rem;
          margin-bottom: 0.9rem;
          line-height: 1.8;
          color: #44403c;
        }
        .article-body strong {
          color: #1c1917;
          font-weight: 600;
        }
        .article-body a {
          color: var(--btn-primary-bg, #8b6f4e);
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        .article-body blockquote {
          border-left: 4px solid var(--btn-primary-bg, #8b6f4e);
          padding: 0.85rem 1.25rem;
          margin: 1.65rem 0;
          font-style: italic;
          color: #44403c;
          background: color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 6%, #faf8f5);
          border-radius: 0 12px 12px 0;
        }
        .article-body ul {
          list-style-type: disc;
          padding-left: 1.5rem;
          margin: 0.9rem 0;
        }
        .article-body ol {
          list-style-type: decimal;
          padding-left: 1.5rem;
          margin: 0.9rem 0;
        }
        .article-body li {
          margin-bottom: 0.45rem;
          line-height: 1.75;
          color: #44403c;
        }
        .article-body ul li::marker,
        .article-body ol li::marker {
          color: var(--btn-primary-bg, #8b6f4e);
        }
        .article-body img {
          border-radius: 14px;
          margin: 1.75rem auto;
          box-shadow: 0 10px 28px rgba(0,0,0,0.06);
          max-width: 100%;
        }
        .article-body hr {
          border: none;
          border-top: 1px solid #e7e5e4;
          margin: 2rem 0;
        }
      `}</style>
    </article>
  );
}
