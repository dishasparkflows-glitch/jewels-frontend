import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiOutlineChevronRight,
  HiOutlineLocationMarker,
  HiOutlineMail,
  HiOutlinePaperAirplane,
  HiOutlinePhone,
  HiOutlineUser,
} from 'react-icons/hi';
import { FaWhatsapp } from 'react-icons/fa';
import { staticPagesAPI } from '../../../shared/api/services';
import PhoneInput from '../../../shared/components/PhoneInput';
import { resolveWhatsAppNumber } from '../../../shared/utils/media';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import { buildContentPageSeoProps } from '../../../shared/utils/seo';

export default function ContactUs({ storeSettings }) {
  const [pageData, setPageData] = useState(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    countryCode: '+91',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    let active = true;
    staticPagesAPI
      .getBySlug('contact-us')
      .then((res) => {
        if (!active) return;
        const data = res.data?.data || res.data;
        if (data) setPageData(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const business = storeSettings?.businessDetails || {};
  const phone = String(business.mobileNumber || '').trim();
  const email = String(business.emailAddress || '').trim();
  const address = String(business.storeAddress || '').trim();
  const whatsappNumber = resolveWhatsAppNumber(storeSettings);
  const directWhatsappUrl = whatsappNumber
    ? `https://api.whatsapp.com/send?phone=${whatsappNumber}&text=${encodeURIComponent(
        'Hello! I would like to connect with the jewellery concierge.'
      )}&type=phone_number&app_absent=0`
    : '';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const firstName = formData.firstName.trim();
    const lastName = formData.lastName.trim();
    const userEmail = formData.email.trim();
    const userPhone = formData.phone.trim();
    const message = formData.message.trim();

    if (!firstName) {
      toast.error('Please enter your first name');
      return;
    }
    if (!lastName) {
      toast.error('Please enter your last name');
      return;
    }
    if (!userEmail) {
      toast.error('Please enter your email address');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    setIsSubmitting(true);
    try {
      const targetPhone = resolveWhatsAppNumber(storeSettings);
      if (!targetPhone) {
        toast.error('Concierge WhatsApp number is not configured.');
        return;
      }
      const formattedPhone = userPhone ? `${formData.countryCode} ${userPhone}` : 'N/A';
      const formattedText = `Name: ${firstName} ${lastName}\nEmail: ${userEmail}\nPhone: ${formattedPhone}\n\nMessage: ${message || ''}`;
      const whatsappUrl = `https://api.whatsapp.com/send?phone=${targetPhone}&text=${encodeURIComponent(
        formattedText
      )}&type=phone_number&app_absent=0`;

      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      toast.success('Opening WhatsApp to send your inquiry...');

      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        countryCode: '+91',
        message: '',
      });
    } catch (err) {
      console.error('Failed to open WhatsApp:', err);
      toast.error('Failed to open WhatsApp. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f9f8fe] text-[#241b52]">
      <SEO
        {...buildContentPageSeoProps({
          page: pageData,
          defaultTitle: 'Contact Us',
          defaultDescription:
            'Reach our concierge for diamond certification, ring sizing, custom orders, or boutique appointments.',
          defaultKeywords:
            'contact jewellery store, diamond consultation, custom jewellery inquiry, customer concierge',
          storeSettings,
        })}
      />
      <Header storeSettings={storeSettings} />

      <main className="flex-1 w-full pb-16">
        {/* Clean Editorial Header Strip */}
        <section className="border-b border-[#eceaf6] bg-[#faf9ff]">
          <div className="mx-auto w-full max-w-[1140px] px-4 sm:px-6 lg:px-8 pt-5 pb-10 sm:pb-12">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#6f6794] mb-6">
              <Link to="/" className="hover:text-[#241b52] transition">
                Home
              </Link>
              <HiOutlineChevronRight className="h-3.5 w-3.5 opacity-60" />
              <span className="font-semibold text-[#241b52]">Contact Us</span>
            </nav>

            <div className="text-center space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#6f57d2]">
                Concierge &amp; Inquiries
              </p>
              <h1 className="fb-brand-font text-3xl sm:text-4xl font-medium tracking-wide text-[#241b52]">
                {pageData?.title || 'Contact Us'}
              </h1>
              <p className="max-w-xl mx-auto text-xs sm:text-sm text-[#5a527a] leading-relaxed">
                Have a question about diamond certification, ring sizing, custom orders, or boutique appointments? Send us a message directly on WhatsApp.
              </p>
            </div>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[1140px] px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">

        {/* Contact Form Card */}
        <section className="mx-auto max-w-3xl rounded-3xl border border-[#eceaf6] bg-white p-6 sm:p-9 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#eceaf6] pb-5 mb-6">
            <div>
              <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#241b52]">
                Send Us a Message
              </h2>
              <p className="mt-0.5 text-xs text-[#5a527a]">
                Fill in your details and submit to continue directly in WhatsApp.
              </p>
            </div>
            {directWhatsappUrl && (
              <a
                href={directWhatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1fa855] px-4 py-2 text-xs font-semibold text-white hover:bg-[#198f47] transition shrink-0"
              >
                <FaWhatsapp className="h-4 w-4" />
                <span>Quick WhatsApp Chat</span>
              </a>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <div>
                <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                  First Name <span className="text-[#6f57d2]">*</span>
                </label>
                <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] focus-within:border-[#6f57d2] focus-within:bg-white transition">
                  <HiOutlineUser className="h-4 w-4 text-[#6f57d2] shrink-0" />
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    required
                    placeholder="Enter your first name"
                    className="w-full bg-transparent text-xs sm:text-sm text-[#241b52] placeholder:text-[#8b84a8] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                  Last Name <span className="text-[#6f57d2]">*</span>
                </label>
                <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] focus-within:border-[#6f57d2] focus-within:bg-white transition">
                  <HiOutlineUser className="h-4 w-4 text-[#6f57d2] shrink-0" />
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    required
                    placeholder="Enter your last name"
                    className="w-full bg-transparent text-xs sm:text-sm text-[#241b52] placeholder:text-[#8b84a8] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                  Email <span className="text-[#6f57d2]">*</span>
                </label>
                <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] focus-within:border-[#6f57d2] focus-within:bg-white transition">
                  <HiOutlineMail className="h-4 w-4 text-[#6f57d2] shrink-0" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="Enter your email address"
                    className="w-full bg-transparent text-xs sm:text-sm text-[#241b52] placeholder:text-[#8b84a8] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                  Phone Number
                </label>
                <PhoneInput
                  variant="lavender"
                  size="md"
                  value={formData.phone}
                  countryCode={formData.countryCode}
                  onChange={(val) => setFormData((prev) => ({ ...prev, phone: val }))}
                  onCountryCodeChange={(countryCode) =>
                    setFormData((prev) => ({ ...prev, countryCode }))
                  }
                  placeholder="Enter your phone number"
                  inputClassName="!text-xs sm:!text-sm !text-[#241b52]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                Message
              </label>
              <textarea
                rows={4}
                name="message"
                value={formData.message}
                onChange={handleChange}
                placeholder="Share your jewellery question, product SKU, or appointment preference..."
                className="w-full rounded-xl border border-[#dcd7f3] bg-[#fcfbff] p-3.5 text-xs sm:text-sm text-[#241b52] placeholder:text-[#8b84a8] focus:border-[#6f57d2] focus:bg-white focus:outline-none min-h-[120px]"
              />
            </div>

            <div className="flex justify-center pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#241b52] px-8 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#3a2e78] disabled:opacity-50 transition cursor-pointer"
              >
                <HiOutlinePaperAirplane className="h-4 w-4 rotate-45" />
                <span>{isSubmitting ? 'Opening WhatsApp...' : 'Send via WhatsApp'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Direct Contact Information Row */}
        {(phone || email || address) && (
          <section className="mx-auto max-w-3xl mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            {phone && (
              <div className="rounded-2xl border border-[#eceaf6] bg-white p-5 flex flex-col items-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f1eeff] text-[#6f57d2] mb-3">
                  <HiOutlinePhone className="h-4 w-4" />
                </div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6f6794] mb-1">
                  Call Us
                </h3>
                <a
                  href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                  className="text-xs font-semibold text-[#241b52] hover:text-[#6f57d2] transition"
                >
                  {phone}
                </a>
              </div>
            )}

            {email && (
              <div className="rounded-2xl border border-[#eceaf6] bg-white p-5 flex flex-col items-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f1eeff] text-[#6f57d2] mb-3">
                  <HiOutlineMail className="h-4 w-4" />
                </div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6f6794] mb-1">
                  Email Concierge
                </h3>
                <a
                  href={`mailto:${email}`}
                  className="text-xs font-semibold text-[#241b52] hover:text-[#6f57d2] transition break-all"
                >
                  {email}
                </a>
              </div>
            )}

            {address && (
              <div className="rounded-2xl border border-[#eceaf6] bg-white p-5 flex flex-col items-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f1eeff] text-[#6f57d2] mb-3">
                  <HiOutlineLocationMarker className="h-4 w-4" />
                </div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6f6794] mb-1">
                  Boutique Studio
                </h3>
                <p className="text-xs text-[#5a527a] leading-snug line-clamp-2">
                  {address}
                </p>
              </div>
            )}
          </section>
        )}
        </div>
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
