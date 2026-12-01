import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import LuxuryDivider from '../../components/common/LuxuryDivider';
import {
  HiOutlineChevronRight,
  HiOutlineChevronDown,
  HiOutlineHome,
  HiOutlineShieldCheck,
  HiOutlineDocumentText,
  HiOutlineArrowRight,
  HiOutlinePlus,
  HiOutlineMinus,
  HiOutlineExternalLink,
  HiOutlineDownload,
} from 'react-icons/hi';
import { staticPagesAPI } from '../../../../shared/api/services';
import { useStoreSettings } from '../../contexts/StoreSettingsContext';
import ContactForm from '../../components/common/ContactForm';

function groupFaqsByTitle(faqs = []) {
  if (!Array.isArray(faqs) || faqs.length === 0) return [];
  const groups = [];
  const groupIndexMap = new Map();

  faqs.forEach((item) => {
    const question = String(item?.question || '').trim();
    const answer = String(item?.answer || '').trim();
    if (!question || !answer) return;

    const title = String(item?.title || '').trim();
    const key = title.toLowerCase();

    if (!groupIndexMap.has(key)) {
      groupIndexMap.set(key, groups.length);
      groups.push({ title, items: [] });
    }
    groups[groupIndexMap.get(key)].items.push({ question, answer });
  });

  return groups;
}

function isExternalUrl(rawPath = '') {
  return /^(https?:\/\/|mailto:|tel:)/i.test(String(rawPath).trim());
}

function normalizeRoutePath(rawPath = '') {
  const trimmed = String(rawPath || '').trim();
  if (!trimmed) return '/';
  if (isExternalUrl(trimmed)) return trimmed;
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function normalizePolicySlug(rawPath = '') {
  return String(rawPath || '')
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
    .replace(/^pages\//, '');
}

export default function StaticPageView() {
  const { slug } = useParams();
  const { settings } = useStoreSettings();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openFaqKey, setOpenFaqKey] = useState('0-0');
  const [openDocIndex, setOpenDocIndex] = useState(0);

  const faqGroups = useMemo(() => groupFaqsByTitle(page?.faqs), [page?.faqs]);
  const documentsList = useMemo(() => {
    const raw = Array.isArray(page?.certificates) && page.certificates.length > 0
      ? page.certificates
      : Array.isArray(page?.documents)
      ? page.documents
      : [];
    return raw.filter((doc) => doc && String(doc.url || '').trim());
  }, [page?.certificates, page?.documents]);

  const policyLinks = useMemo(() => {
    const rawPolicies = settings?.footerLinks?.policies;
    if (!Array.isArray(rawPolicies)) return [];
    return rawPolicies
      .filter(
        (item) =>
          item &&
          item.status !== 'inactive' &&
          String(item.name || '').trim() &&
          String(item.path || '').trim()
      )
      .map((item) => ({
        name: String(item.name).trim(),
        path: normalizeRoutePath(item.path),
        external: isExternalUrl(item.path),
        policySlug: normalizePolicySlug(item.path),
      }));
  }, [settings?.footerLinks?.policies]);

  const currentSlugNormalized = normalizePolicySlug(slug);
  const isContactPage = currentSlugNormalized === 'contact-us' || currentSlugNormalized === 'contact';

  const activePolicyIndex = useMemo(() => {
    if (!currentSlugNormalized || policyLinks.length === 0) return -1;
    return policyLinks.findIndex((item) => !item.external && item.policySlug === currentSlugNormalized);
  }, [policyLinks, currentSlugNormalized]);

  const isPolicyPage =
    !isContactPage &&
    policyLinks.length > 0 &&
    (activePolicyIndex !== -1 ||
      /(policy|privacy|terms|shipping|return|refund|exchange|warranty|buyback)/i.test(currentSlugNormalized));

  useEffect(() => {
    let isMounted = true;
    const fetchPage = async () => {
      if (!slug) {
        setError('Page not found');
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError(null);
        const res = await staticPagesAPI.getBySlug(slug);
        const data = res.data?.data || res.data;
        if (!isMounted) return;
        if (data) {
          setPage(data);
        } else {
          setError('Page not found');
        }
      } catch (err) {
        if (!isMounted) return;
        console.error('Failed to load page:', err);
        setError('Page not found');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchPage();
    setOpenFaqKey('0-0');
    setOpenDocIndex(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] bg-[#fbfaf8] py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className={`${isPolicyPage ? 'max-w-5xl' : 'max-w-4xl'} mx-auto space-y-6 animate-pulse`}>
          <div className="h-4 w-48 bg-stone-200 rounded" />
          <div className="h-10 w-72 bg-stone-300 rounded mx-auto" />
          {isPolicyPage ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
              <div className="lg:col-span-4 h-72 bg-stone-200/80 rounded-lg" />
              <div className="lg:col-span-8 space-y-4">
                <div className="h-24 bg-stone-200/80 rounded-lg" />
                <div className="h-40 bg-stone-200/80 rounded-lg" />
                <div className="h-40 bg-stone-200/80 rounded-lg" />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-28 bg-stone-200 rounded-lg" />
              <div className="h-40 bg-stone-200 rounded-lg" />
              <div className="h-40 bg-stone-200 rounded-lg" />
            </div>
          )}
        </div>
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="min-h-[60vh] bg-[#fbfaf8] flex flex-col items-center justify-center py-20 px-4 text-center">
        <h1 className="font-serif text-3xl font-bold text-stone-900 mb-3">Page Not Found</h1>
        <p className="text-sm text-stone-500 mb-6 max-w-md">
          The requested page could not be found or is currently unavailable.
        </p>
        <Link
          to="/"
          style={{
            backgroundColor: 'var(--btn-primary-bg, #1c1917)',
            color: 'var(--btn-primary-text, #ffffff)',
          }}
          className="inline-flex items-center justify-center px-6 py-2.5 rounded-full text-xs font-semibold tracking-wider uppercase hover:opacity-90 transition-opacity"
        >
          Return to Home
        </Link>
      </div>
    );
  }

  const containerMaxWidth = isPolicyPage ? 'max-w-4xl lg:max-w-[920px]' : 'max-w-4xl';

  const handleDownloadDocument = async (doc, idx) => {
    if (!doc?.url) return;
    const isPdf = doc.fileType === 'pdf' || /\.pdf(\?|$)/i.test(doc.url || doc.name || '');
    const fallbackName =
      doc.name ||
      doc.fileName ||
      `${(doc.title || `certificate-${idx + 1}`).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${
        isPdf ? 'pdf' : 'jpg'
      }`;

    try {
      const response = await fetch(doc.url);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fallbackName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(doc.url, '_blank', 'noopener,noreferrer');
    }
  };

  const renderDocumentSections = () => {
    if (documentsList.length === 0) return null;

    return (
      <section className="mt-5 bg-white rounded-lg border border-stone-200/90 p-3.5 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-center gap-2.5 text-center">
          <h2 className="font-serif text-base sm:text-lg font-semibold text-stone-900 leading-tight">
            View Certificate
          </h2>
          <span
            style={{
              backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 10%, white)',
              color: 'var(--btn-primary-bg, #8b6f4e)',
              borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 22%, white)',
            }}
            className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
          >
            {documentsList.length} {documentsList.length === 1 ? 'Document' : 'Documents'}
          </span>
        </div>

        <div className="space-y-3.5">
          {documentsList.map((doc, idx) => {
            const isOpen = openDocIndex === idx;
            const isPdf = doc.fileType === 'pdf' || /\.pdf(\?|$)/i.test(doc.url || doc.name || '');
            const displayTitle = doc.title || `Certificate ${idx + 1}`;

            return (
              <div
                key={`${doc.url}-${idx}`}
                className="rounded-xl border border-stone-200/90 bg-white overflow-hidden shadow-2xs"
              >
                <div className="px-3.5 sm:px-4 py-2.5 sm:py-3 bg-[#fcfaf7] border-b border-stone-100 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => setOpenDocIndex((prev) => (prev === idx ? null : idx))}
                    aria-expanded={isOpen}
                    className="flex items-center gap-2 min-w-0 text-left cursor-pointer group"
                  >
                    <span className="text-stone-400 group-hover:text-stone-700 transition-colors shrink-0">
                      {isOpen ? (
                        <HiOutlineChevronDown className="w-4 h-4" />
                      ) : (
                        <HiOutlineChevronRight className="w-4 h-4" />
                      )}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-stone-900 truncate">
                      {displayTitle}
                    </span>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg, #1c1917)',
                        color: 'var(--btn-primary-text, #ffffff)',
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold hover:opacity-90 transition-opacity"
                    >
                      <HiOutlineExternalLink className="w-3.5 h-3.5" />
                      <span>Open</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleDownloadDocument(doc, idx)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-[11px] sm:text-xs font-semibold text-stone-700 transition-colors cursor-pointer"
                    >
                      <HiOutlineDownload className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="bg-[#f8f6f2]">
                    {isPdf ? (
                      <iframe
                        src={`${String(doc.url).split('#')[0]}#toolbar=0&navpanes=0&view=FitH`}
                        title={displayTitle}
                        className="w-full h-[560px] sm:h-[820px] bg-white border-0 block"
                      />
                    ) : (
                      <div className="p-3 sm:p-5 flex items-center justify-center">
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block max-w-full"
                          title={`Open ${displayTitle}`}
                        >
                          <img
                            src={doc.url}
                            alt={displayTitle}
                            className="max-h-[540px] w-auto max-w-full object-contain rounded-lg shadow-2xs mx-auto"
                            loading="lazy"
                          />
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  const renderFaqSections = () => {
    if (faqGroups.length === 0) return null;
    return (
      <div className="mt-8 space-y-7">
        {faqGroups.map((group, groupIdx) => (
          <section key={`${group.title || 'general'}-${groupIdx}`} className="space-y-3">
            {group.title && (
              <h2 className="font-serif text-xl sm:text-2xl font-medium text-stone-900 tracking-tight">
                {group.title}
              </h2>
            )}
            <div className="space-y-2.5">
              {group.items.map((item, itemIdx) => {
                const key = `${groupIdx}-${itemIdx}`;
                const isOpen = openFaqKey === key;
                return (
                  <div
                    key={key}
                    className="rounded-lg border border-stone-200/90 bg-white shadow-2xs overflow-hidden transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqKey((prev) => (prev === key ? null : key))}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 px-4 sm:px-5 py-3.5 text-left hover:bg-stone-50/70 transition-colors cursor-pointer"
                    >
                      <span className="text-sm sm:text-[15px] font-medium text-stone-900 leading-snug">
                        {item.question}
                      </span>
                      <span className="w-6 h-6 rounded-full flex items-center justify-center text-stone-500 shrink-0">
                        {isOpen ? (
                          <HiOutlineMinus className="w-4 h-4" />
                        ) : (
                          <HiOutlinePlus className="w-4 h-4" />
                        )}
                      </span>
                    </button>
                    <div className={`accordion-collapse ${isOpen ? 'open' : ''}`}>
                      <div className="accordion-collapse-inner">
                        <div className="px-4 sm:px-5 pb-4 pt-0.5 text-xs sm:text-sm text-stone-600 leading-relaxed whitespace-pre-line">
                          {item.answer}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#fbfaf8] text-[#1c1917] pb-20 sm:pb-24">
      <SEO
        title={page.seo?.metaTitle || page.seoTitle || page.title}
        description={page.seo?.metaDescription || page.metaDescription}
        keywords={page.seo?.keywords || page.keywords}
        type="article"
      />

      {/* ─── Header Band ────────────────────────────────────── */}
      <div className="bg-white border-b border-stone-200/80">
        <div className={`${containerMaxWidth} mx-auto px-4 sm:px-6 lg:px-8 pt-2.5 pb-2.5 sm:pb-3`}>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-stone-500 mb-1 sm:mb-1.5">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-stone-900 transition-colors">
              <HiOutlineHome className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
            <HiOutlineChevronRight className="w-3 h-3 text-stone-300" />
            {isPolicyPage && (
              <>
                <span className="text-stone-500">Policies</span>
                <HiOutlineChevronRight className="w-3 h-3 text-stone-300" />
              </>
            )}
            <span className="text-stone-900 font-medium truncate">{page.title}</span>
          </nav>

          <div className="text-center max-w-2xl mx-auto">
            <h1 className="font-serif text-lg sm:text-xl font-normal tracking-tight text-stone-900 leading-tight">
              {page.title}
            </h1>
            <LuxuryDivider className="mt-1" lineWidth="w-12 sm:w-16" starSize="w-3 h-3" />
          </div>
        </div>
      </div>

      {/* ─── Main Body ──────────────────────────────────────── */}
      <div className={`${containerMaxWidth} mx-auto px-4 sm:px-6 lg:px-8 pt-4`}>
        {isPolicyPage ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            {/* Left Sidebar: All Policies */}
            <aside aria-label="All policies" className="lg:col-span-4 lg:sticky lg:top-28 space-y-4">
              <div className="bg-white rounded-lg border border-stone-200/90 shadow-2xs overflow-hidden">
                <div className="px-4 sm:px-5 py-4 border-b border-stone-100 bg-[#fcfaf7] flex items-center gap-2.5">
                  <div
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 12%, white)',
                      color: 'var(--btn-primary-bg, #8b6f4e)',
                    }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  >
                    <HiOutlineShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-serif text-base sm:text-lg font-medium text-stone-900 leading-tight">
                      All Policies
                    </h2>
                  </div>
                </div>

                <nav className="p-2 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible">
                  {policyLinks.map((item) => {
                    const isActive = !item.external && item.policySlug === currentSlugNormalized;
                    const baseClasses =
                      'group flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs sm:text-[13px] transition-all shrink-0 lg:shrink lg:w-full border';
                    const activeStyle = isActive
                      ? {
                          backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 10%, white)',
                          color: 'var(--btn-primary-bg, #8b6f4e)',
                          borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 26%, white)',
                        }
                      : undefined;

                    const inner = (
                      <>
                        <span className="flex items-center gap-2 min-w-0">
                          <HiOutlineDocumentText
                            className={`w-4 h-4 shrink-0 ${
                              isActive ? '' : 'text-stone-400 group-hover:text-stone-600'
                            }`}
                          />
                          <span className={`truncate ${isActive ? 'font-semibold' : 'font-medium'}`}>
                            {item.name}
                          </span>
                        </span>
                        <HiOutlineChevronRight
                          className={`hidden lg:block w-3.5 h-3.5 shrink-0 transition-transform ${
                            isActive
                              ? 'translate-x-0.5 opacity-100'
                              : 'text-stone-300 group-hover:text-stone-500 group-hover:translate-x-0.5'
                          }`}
                        />
                      </>
                    );

                    if (item.external) {
                      const isHttp = /^https?:\/\//i.test(item.path);
                      return (
                        <a
                          key={`${item.name}-${item.path}`}
                          href={item.path}
                          target={isHttp ? '_blank' : undefined}
                          rel={isHttp ? 'noopener noreferrer' : undefined}
                          className={`${baseClasses} border-transparent text-stone-600 hover:bg-stone-50 hover:text-stone-900`}
                        >
                          {inner}
                        </a>
                      );
                    }

                    return (
                      <Link
                        key={`${item.name}-${item.path}`}
                        to={item.path}
                        aria-current={isActive ? 'page' : undefined}
                        style={activeStyle}
                        className={`${baseClasses} ${
                          isActive
                            ? 'shadow-2xs'
                            : 'border-transparent text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                        }`}
                      >
                        {inner}
                      </Link>
                    );
                  })}
                </nav>
              </div>

              {/* Concierge Help Box */}
              <div className="hidden lg:block bg-white rounded-lg border border-stone-200/90 p-4 sm:p-5 shadow-2xs space-y-2.5">
                <p className="text-xs font-semibold text-stone-900">Need clarification?</p>
                <p className="text-xs text-stone-500 leading-relaxed">
                  Our jewellery concierge is happy to help with any questions regarding our policies.
                </p>
                <Link
                  to="/contact-us"
                  style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                >
                  <span>Contact Concierge</span>
                  <HiOutlineArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </aside>

            {/* Right Main Content */}
            <div className="lg:col-span-8 min-w-0 space-y-4">
              <div className="bg-white rounded-lg border border-stone-200/90 p-3.5 sm:p-4 shadow-2xs">
                <article
                  className="policy-rich-content prose prose-stone max-w-none text-xs leading-relaxed text-stone-700
                    prose-headings:font-serif prose-headings:font-normal prose-headings:text-stone-900
                    prose-h2:text-sm sm:prose-h2:text-base prose-h2:mt-3 prose-h2:mb-1.5
                    prose-h3:text-xs sm:prose-h3:text-sm prose-h3:mt-2.5 prose-h3:mb-1
                    prose-p:my-1.5 prose-p:leading-relaxed
                    prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5
                    [&_a]:text-[var(--btn-primary-bg,#8b6f4e)] [&_a]:underline hover:[&_a]:opacity-80
                    prose-strong:text-stone-900 prose-strong:font-semibold
                    prose-img:rounded-lg prose-img:shadow-sm"
                  dangerouslySetInnerHTML={{ __html: page.content || '' }}
                />
                {renderFaqSections()}
              </div>
              {renderDocumentSections()}
            </div>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-lg border border-stone-200/90 p-3.5 sm:p-5 shadow-2xs">
              <article
                className="policy-rich-content prose prose-stone max-w-none text-xs leading-relaxed text-stone-700
                  prose-headings:font-sans prose-headings:font-bold prose-headings:text-stone-900
                  prose-h2:text-sm sm:prose-h2:text-base prose-h2:mt-3 prose-h2:mb-1.5
                  prose-h3:text-xs sm:prose-h3:text-sm prose-h3:mt-2.5 prose-h3:mb-1
                  prose-p:my-1.5 prose-p:leading-relaxed
                  prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5
                  [&_a]:text-[var(--btn-primary-bg,#8b6f4e)] [&_a]:underline hover:[&_a]:opacity-80
                  prose-strong:text-stone-900 prose-strong:font-semibold
                  prose-img:rounded-xl prose-img:shadow-sm"
                dangerouslySetInnerHTML={{ __html: page.content || '' }}
              />
            </div>

            {renderFaqSections()}
            {renderDocumentSections()}

            {/* If Contact Us page, render luxury contact form */}
            {isContactPage && (
              <div className="mt-8 bg-white rounded-lg p-6 sm:p-10 border border-stone-200/80 shadow-2xs">
                <ContactForm />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
