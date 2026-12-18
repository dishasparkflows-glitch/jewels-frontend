import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  HiOutlineCheckCircle,
  HiOutlinePhotograph,
  HiOutlineUpload,
  HiOutlineX
} from 'react-icons/hi';
import api from '../../../shared/api/axios';
import { customInquiryAPI } from '../../../shared/api/services';
import PhoneInput from '../../../shared/components/PhoneInput';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';
import { normalizeSeoKeywords } from '../../../shared/utils/seo';

const JEWELLERY_TYPES = [
  'Ring / Band',
  'Earrings',
  'Pendant',
  'Bracelet',
  'Necklace',
  'Bangles',
  'Bridal Set',
  'Other'
];
const BUDGET_OPTIONS = [
  'Under ₹25,000',
  '₹25,000 - ₹50,000',
  '₹50,000 - ₹1,00,000',
  '₹1,00,000 - ₹2,50,000',
  '₹2,50,000 - ₹5,00,000',
  'Above ₹5,00,000+',
  'Flexible / Discuss Later'
];

const EMPTY_CATEGORIES = [];

export default function CustomDesign({
  storeSettings,
  categories = EMPTY_CATEGORIES
}) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    stoneType: '',
    metalType: '',
    budget: '',
    comments: ''
  });
  const [countryCode, setCountryCode] = useState('+91');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [stoneOptions, setStoneOptions] = useState([]);
  const [metalOptions, setMetalOptions] = useState([]);
  const [images, setImages] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      api.get('/diamond-types/lookup'),
      api.get('/metal-purities/lookup')
    ]).then(([diamondRes, metalRes]) => {
      if (!mounted) return;
      if (diamondRes.status === 'fulfilled') {
        const list = diamondRes.value?.data?.data || [];
        const names = list
          .filter(
            (item) => item?.name && (!item.status || item.status === 'active')
          )
          .map((item) => item.name);
        if (names.length > 0) setStoneOptions(names);
      }
      if (metalRes.status === 'fulfilled') {
        const list = metalRes.value?.data?.data || [];
        const names = list
          .filter(
            (item) =>
              (item?.name || item?.purity) &&
              (!item.status || item.status === 'active')
          )
          .map((item) => item.name || item.purity);
        if (names.length > 0) setMetalOptions(names);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const toggleType = (item) => {
    setSelectedTypes((prev) =>
      prev.includes(item) ? prev.filter((t) => t !== item) : [...prev, item]
    );
  };

  const uploadSingleImage = async (file, targetId) => {
    const rawType = (file.type || '').split(';')[0].trim().toLowerCase();
    const contentType =
      rawType ||
      (/\.png$/i.test(file.name)
        ? 'image/png'
        : /\.webp$/i.test(file.name)
          ? 'image/webp'
          : 'image/jpeg');

    try {
      const presignedRes = await api.post('/upload/presigned-url', {
        module: 'custom-inquiries',
        contentType
      });
      const uploadData = presignedRes.data?.data;
      if (!uploadData?.uploadUrl || !uploadData?.key) {
        throw new Error('Presigned URL unavailable');
      }

      await axios.put(uploadData.uploadUrl, file, {
        headers: { 'Content-Type': contentType }
      });

      const finalUrl = uploadData.fileUrl || uploadData.url;
      setImages((prev) =>
        prev.map((img) =>
          img.id === targetId
            ? { ...img, url: finalUrl, key: uploadData.key, uploading: false }
            : img
        )
      );
    } catch {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages((prev) =>
          prev.map((img) =>
            img.id === targetId
              ? {
                  ...img,
                  url: reader.result,
                  key: `local-${targetId}`,
                  uploading: false
                }
              : img
          )
        );
      };
      reader.onerror = () => {
        setImages((prev) =>
          prev.map((img) =>
            img.id === targetId
              ? { ...img, uploading: false, error: 'Failed' }
              : img
          )
        );
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFilesSelected = (fileList) => {
    const files = Array.from(fileList || []).filter((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`"${file.name}" is not a valid image file`);
        return false;
      }
      if (file.size > 12 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds 12MB size limit`);
        return false;
      }
      return true;
    });

    if (files.length === 0) return;

    const queued = files.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      preview: URL.createObjectURL(file),
      url: '',
      key: '',
      uploading: true
    }));

    setImages((prev) => [...prev, ...queued]);
    queued.forEach((entry, idx) => uploadSingleImage(files[idx], entry.id));
  };

  const removeImage = async (targetId) => {
    const match = images.find((img) => img.id === targetId);
    if (!match) return;
    if (match.preview?.startsWith('blob:')) URL.revokeObjectURL(match.preview);
    setImages((prev) => prev.filter((img) => img.id !== targetId));

    if (match.key && !String(match.key).startsWith('local-')) {
      api.delete('/upload', { data: { key: match.key } }).catch(() => {});
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('Please enter your full name');
      return;
    }
    if (
      !formData.email.trim() ||
      !/^\S+@\S+\.\S+$/.test(formData.email.trim())
    ) {
      toast.error('Please enter a valid email address');
      return;
    }
    if (!formData.phone.trim()) {
      toast.error('Please enter your phone number');
      return;
    }
    if (stoneOptions.length > 0 && !formData.stoneType) {
      toast.error('Please choose a preferred stone');
      return;
    }
    if (selectedTypes.length === 0) {
      toast.error('Please choose at least one jewellery type');
      return;
    }
    if (metalOptions.length > 0 && !formData.metalType) {
      toast.error('Please select a metal / purity option');
      return;
    }
    if (!formData.budget) {
      toast.error('Please select your estimated budget range');
      return;
    }
    if (images.some((img) => img.uploading)) {
      toast('Reference images are still uploading…');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        customer: {
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: {
            countryCode: countryCode.replace(/^\+/, ''),
            number: formData.phone.trim()
          }
        },
        requirements: {
          stoneType: formData.stoneType,
          jewelryTypes: selectedTypes,
          metalType: formData.metalType,
          budget: formData.budget,
          comments: formData.comments.trim()
        },
        referenceImages: images
          .filter((img) => img.url)
          .map((img) => ({
            url: img.url,
            key: img.key || ''
          }))
      };

      const res = await customInquiryAPI.create(payload);
      toast.success(
        res?.data?.message || 'Your custom design request has been submitted!'
      );
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          'Unable to submit custom inquiry. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      stoneType: '',
      metalType: '',
      budget: '',
      comments: ''
    });
    setSelectedTypes([]);
    setImages([]);
    setSubmitted(false);
  };

  return (
    <div className="frontend-c flex min-h-screen flex-col">
      <SEO
        storeSettings={storeSettings}
        title="Custom Bespoke Jewellery Design"
        description="Design your custom handcrafted jewellery or engagement ring with bespoke CAD consultation."
        keywords={
          normalizeSeoKeywords(
            storeSettings?.seo?.keywords || storeSettings?.seo?.metaKeywords
          ) ||
          'custom jewellery, bespoke engagement ring, CAD jewellery design, handcrafted fine jewellery'
        }
      />
      <Header storeSettings={storeSettings} categories={categories} />

      <main className="flex-1 bg-white">
        {/* Clean Editorial Header Strip */}
        <section className="border-b border-[#eceaf6] bg-[#faf9ff]">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 text-center space-y-2">
            <h1 className="fb-brand-font text-2xl sm:text-3xl font-semibold tracking-tight text-[#2c2c54]">
              Design Your Custom Jewellery
            </h1>
            <p className="mx-auto max-w-xl text-xs sm:text-sm text-[#5a527a] leading-relaxed">
              Share your sketch, preferred stones, metal purity, and notes. Our
              design consultants will prepare a bespoke CAD concept and quote.
            </p>
          </div>
        </section>

        {/* Inquiry Form Section */}
        <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          {submitted ? (
            <div className="rounded-2xl border border-[#eceaf6] bg-[#faf9ff]/60 p-8 sm:p-12 text-center shadow-2xs space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f2f0fa] text-[#2c2c54]">
                <HiOutlineCheckCircle className="h-8 w-8" />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#2c2c54]">
                Request Received
              </p>
              <h2 className="fb-brand-font text-2xl font-semibold tracking-tight text-[#2c2c54]">
                Thank You for Crafting With Us
              </h2>
              <p className="mx-auto max-w-md text-xs sm:text-sm text-[#5a527a] leading-relaxed">
                Our design consultant has received your custom jewellery
                requirements and will contact you shortly at{' '}
                <span className="font-semibold text-[#2c2c54]">
                  {formData.email}
                </span>
                .
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-full bg-[#2c2c54] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#3a2e78] transition cursor-pointer"
                >
                  Submit Another Request
                </button>
                <Link
                  to="/shop"
                  className="rounded-full border border-[#d9d4f5] bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#2c2c54] hover:bg-[#faf9ff] transition"
                >
                  Explore Creations
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-8 shadow-2xs space-y-7"
            >
              {/* Contact Information */}
              <div className="space-y-4">
                <div className="border-b border-[#f0eef9] pb-2.5">
                  <h2 className="text-sm font-semibold text-[#2c2c54]">
                    Contact Information
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#3d355e] mb-1.5">
                      Full Name <span className="text-[#2c2c54]">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="Enter your full name"
                      className="w-full h-10 rounded-xl border border-[#dcd7f3] bg-white px-3.5 text-xs sm:text-sm text-[#2c2c54] placeholder:text-[#8b84a8] focus:border-[#2c2c54] focus:outline-none transition"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3d355e] mb-1.5">
                      Email Address <span className="text-[#2c2c54]">*</span>
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="you@example.com"
                      className="w-full h-10 rounded-xl border border-[#dcd7f3] bg-white px-3.5 text-xs sm:text-sm text-[#2c2c54] placeholder:text-[#8b84a8] focus:border-[#2c2c54] focus:outline-none transition"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2 max-w-md">
                    <label className="block text-xs font-medium text-[#3d355e] mb-1.5">
                      Phone / WhatsApp Number{' '}
                      <span className="text-[#2c2c54]">*</span>
                    </label>
                    <PhoneInput
                      value={formData.phone}
                      onChange={(phone) =>
                        setFormData((p) => ({ ...p, phone }))
                      }
                      countryCode={countryCode}
                      onCountryCodeChange={setCountryCode}
                      placeholder="Phone number"
                      variant="lavender"
                      className="h-10 !bg-white"
                      inputClassName="!text-xs sm:!text-sm !text-[#2c2c54] placeholder:text-[#8b84a8]"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Design Specifications */}
              <div className="space-y-5">
                <div className="border-b border-[#f0eef9] pb-2.5">
                  <h2 className="text-sm font-semibold text-[#2c2c54]">
                    Design Specifications
                  </h2>
                </div>

                {/* Jewellery Types */}
                <div>
                  <label className="block text-xs font-medium text-[#3d355e] mb-2">
                    Jewellery Type(s) <span className="text-[#2c2c54]">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {JEWELLERY_TYPES.map((typeName) => {
                      const active = selectedTypes.includes(typeName);
                      return (
                        <button
                          key={typeName}
                          type="button"
                          onClick={() => toggleType(typeName)}
                          className={`rounded-lg border px-3.5 py-2 text-xs transition cursor-pointer ${
                            active
                              ? 'border-[#2c2c54] bg-[#f3f0fc] font-semibold text-[#2c2c54] ring-1 ring-[#2c2c54]/15'
                              : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                          }`}
                        >
                          {typeName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Stone & Metal */}
                {(stoneOptions.length > 0 || metalOptions.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {stoneOptions.length > 0 && (
                      <div>
                        <label className="block text-xs font-medium text-[#3d355e] mb-2">
                          Preferred Stone{' '}
                          <span className="text-[#2c2c54]">*</span>
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {stoneOptions.map((stone) => {
                            const active = formData.stoneType === stone;
                            return (
                              <button
                                key={stone}
                                type="button"
                                onClick={() =>
                                  setFormData((p) => ({
                                    ...p,
                                    stoneType: stone
                                  }))
                                }
                                className={`rounded-lg border px-3.5 py-2 text-xs transition cursor-pointer ${
                                  active
                                    ? 'border-[#2c2c54] bg-[#f3f0fc] font-semibold text-[#2c2c54] ring-1 ring-[#2c2c54]/15'
                                    : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                                }`}
                              >
                                {stone}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {metalOptions.length > 0 && (
                      <div>
                        <label className="block text-xs font-medium text-[#3d355e] mb-2">
                          Metal &amp; Purity{' '}
                          <span className="text-[#2c2c54]">*</span>
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {metalOptions.map((metal) => {
                            const active = formData.metalType === metal;
                            return (
                              <button
                                key={metal}
                                type="button"
                                onClick={() =>
                                  setFormData((p) => ({
                                    ...p,
                                    metalType: metal
                                  }))
                                }
                                className={`rounded-lg border px-3.5 py-2 text-xs transition cursor-pointer ${
                                  active
                                    ? 'border-[#2c2c54] bg-[#f3f0fc] font-semibold text-[#2c2c54] ring-1 ring-[#2c2c54]/15'
                                    : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                                }`}
                              >
                                {metal}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Budget Range */}
                <div>
                  <label className="block text-xs font-medium text-[#3d355e] mb-2">
                    Estimated Budget <span className="text-[#2c2c54]">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {BUDGET_OPTIONS.map((budgetOption) => {
                      const active = formData.budget === budgetOption;
                      return (
                        <button
                          key={budgetOption}
                          type="button"
                          onClick={() =>
                            setFormData((p) => ({ ...p, budget: budgetOption }))
                          }
                          className={`rounded-lg border px-3.5 py-2 text-xs transition cursor-pointer ${
                            active
                              ? 'border-[#2c2c54] bg-[#f3f0fc] font-semibold text-[#2c2c54] ring-1 ring-[#2c2c54]/15'
                              : 'border-[#e3e0ef] bg-white font-medium text-[#564e77] hover:border-[#b7afe0]'
                          }`}
                        >
                          {budgetOption}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Inspiration Images & Notes */}
              <div className="space-y-4">
                <div className="border-b border-[#f0eef9] pb-2.5">
                  <h2 className="text-sm font-semibold text-[#2c2c54]">
                    Reference Images &amp; Notes
                  </h2>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3d355e] mb-2">
                    Upload Sketches, Photos, or Screenshots (Optional)
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setDragging(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      handleFilesSelected(e.dataTransfer.files);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex flex-col items-center justify-center rounded-xl border border-dashed p-5 text-center transition cursor-pointer ${
                      dragging
                        ? 'border-[#2c2c54] bg-[#f3f0fc]'
                        : 'border-[#d6cff3] bg-[#fcfbfe] hover:border-[#2c2c54]'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => {
                        handleFilesSelected(e.target.files);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f1eeff] text-[#2c2c54] mb-2">
                      <HiOutlineUpload className="h-4.5 w-4.5" />
                    </div>
                    <p className="text-xs font-medium text-[#2c2c54]">
                      Click or drag reference images here to upload
                    </p>
                  </div>

                  {images.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {images.map((img) => (
                        <div
                          key={img.id}
                          className="relative overflow-hidden rounded-xl border border-[#eceaf6] bg-[#faf9ff] aspect-square"
                        >
                          {img.preview || img.url ? (
                            <img
                              src={img.preview || img.url}
                              alt={img.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[#2c2c54]">
                              <HiOutlinePhotograph className="h-6 w-6" />
                            </div>
                          )}
                          {img.uploading && (
                            <div className="absolute inset-0 flex items-center justify-center bg-[#2c2c54]/55 text-[11px] font-medium text-white">
                              Uploading…
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeImage(img.id);
                            }}
                            aria-label="Remove image"
                            className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#2c2c54] shadow hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <HiOutlineX className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3d355e] mb-1.5">
                    Additional Notes / Preferences
                  </label>
                  <textarea
                    rows={4}
                    value={formData.comments}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, comments: e.target.value }))
                    }
                    placeholder="Share diamond cut, carat weight, engraving details, ring size, or target occasion date..."
                    className="w-full rounded-xl border border-[#dcd7f3] bg-white p-3.5 text-xs sm:text-sm text-[#2c2c54] placeholder:text-[#8b84a8] focus:border-[#2c2c54] focus:outline-none transition"
                  />
                </div>
              </div>

              {/* Submit Footer */}
              <div className="flex items-center justify-center border-t border-[#f0eef9] pt-5">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full sm:w-auto items-center justify-center rounded-full bg-[#2c2c54] px-8 py-3 text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-[#34286e] disabled:opacity-50 transition cursor-pointer"
                >
                  {submitting
                    ? 'Submitting Request…'
                    : 'Submit Custom Design Request'}
                </button>
              </div>
            </form>
          )}
        </section>
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
