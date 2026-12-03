import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  HiOutlineCheckCircle,
  HiOutlinePhotograph,
  HiOutlineUpload,
  HiOutlineX,
} from 'react-icons/hi';
import api from '../../../shared/api/axios';
import { customInquiryAPI } from '../../../shared/api/services';
import PhoneInput from '../../../shared/components/PhoneInput';
import Header from '../components/Header';
import Footer from '../components/Footer';

const JEWELLERY_TYPES = [
  'Ring / Band',
  'Earrings',
  'Pendant',
  'Bracelet',
  'Necklace',
  'Bangles',
  'Bridal Set',
  'Other',
];
const BUDGET_OPTIONS = [
  'Under ₹25,000',
  '₹25,000 - ₹50,000',
  '₹50,000 - ₹1,00,000',
  '₹1,00,000 - ₹2,50,000',
  '₹2,50,000 - ₹5,00,000',
  'Above ₹5,00,000+',
  'Flexible / Discuss Later',
];

export default function CustomDesign({ storeSettings }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    stoneType: '',
    metalType: '',
    budget: '',
    comments: '',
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
      api.get('/metal-purities/lookup'),
    ]).then(([diamondRes, metalRes]) => {
      if (!mounted) return;
      if (diamondRes.status === 'fulfilled') {
        const list = diamondRes.value?.data?.data || [];
        const names = list
          .filter((item) => item?.name && (!item.status || item.status === 'active'))
          .map((item) => item.name);
        if (names.length > 0) setStoneOptions(names);
      }
      if (metalRes.status === 'fulfilled') {
        const list = metalRes.value?.data?.data || [];
        const names = list
          .filter((item) => (item?.name || item?.purity) && (!item.status || item.status === 'active'))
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
        contentType,
      });
      const uploadData = presignedRes.data?.data;
      if (!uploadData?.uploadUrl || !uploadData?.key) {
        throw new Error('Presigned URL unavailable');
      }

      await axios.put(uploadData.uploadUrl, file, {
        headers: { 'Content-Type': contentType },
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
              ? { ...img, url: reader.result, key: `local-${targetId}`, uploading: false }
              : img
          )
        );
      };
      reader.onerror = () => {
        setImages((prev) =>
          prev.map((img) =>
            img.id === targetId ? { ...img, uploading: false, error: 'Failed' } : img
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
      uploading: true,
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
    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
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
            number: formData.phone.trim(),
          },
        },
        requirements: {
          stoneType: formData.stoneType,
          jewelryTypes: selectedTypes,
          metalType: formData.metalType,
          budget: formData.budget,
          comments: formData.comments.trim(),
        },
        referenceImages: images
          .filter((img) => img.url)
          .map((img) => ({
            url: img.url,
            key: img.key || '',
          })),
      };

      const res = await customInquiryAPI.create(payload);
      toast.success(
        res?.data?.message || 'Your custom design request has been submitted!'
      );
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      toast.error(
        err?.response?.data?.message || 'Unable to submit custom inquiry. Please try again.'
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
      comments: '',
    });
    setSelectedTypes([]);
    setImages([]);
    setSubmitted(false);
  };

  return (
    <div className="frontend-b flex flex-col">
      <Header storeSettings={storeSettings} />

      <main className="flex-1 bg-[#faf9ff]">
        {/* Top Hero Banner */}
        <section className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10 pt-6 sm:pt-8">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#241b52] via-[#34276e] to-[#4c3c94] px-6 py-9 sm:px-12 sm:py-12 text-center text-white shadow-sm">
            <div className="mx-auto flex max-w-2xl flex-col items-center space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#cfc6ff]">
                Bespoke Design Studio
              </p>
              <h1 className="fb-brand-font text-2xl sm:text-4xl font-medium tracking-wide">
                Design Without Limits
              </h1>
              <p className="mx-auto text-xs sm:text-sm text-[#e8e5ff]/90 leading-relaxed max-w-xl">
                Share your sketch, dream stone, or heirloom inspiration. Our master jewellers craft a bespoke 3D CAD concept and tailored quote just for you.
              </p>
            </div>

            <div className="mx-auto mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-4xl text-center">
              {[
                { step: '01', title: 'Share Your Vision', desc: 'Choose stone, metal & upload reference photos' },
                { step: '02', title: '3D CAD & Craft Quote', desc: 'Receive tailored design renders within 24–48 hrs' },
                { step: '03', title: 'Handcrafted Delivery', desc: 'IGI certified bespoke piece delivered safely' },
              ].map((s) => (
                <div
                  key={s.step}
                  className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-xs"
                >
                  <span className="text-[10px] font-bold tracking-[0.22em] text-[#d3c8ff]">
                    STEP {s.step}
                  </span>
                  <p className="mt-0.5 text-xs font-semibold text-white">{s.title}</p>
                  <p className="mt-0.5 text-[11px] text-[#e8e5ff]/80">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Inquiry Form Section */}
        <section className="mx-auto max-w-[1040px] px-3 sm:px-6 lg:px-10 py-8 sm:py-12">
          {submitted ? (
            <div className="rounded-2xl border border-[#eceaf6] bg-white p-8 sm:p-12 text-center shadow-xs space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#eae8ff] text-[#6f57d2]">
                <HiOutlineCheckCircle className="h-8 w-8" />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#6f57d2]">
                Bespoke Request Received
              </p>
              <h2 className="fb-brand-font text-2xl sm:text-3xl font-medium text-[#241b52]">
                Thank You for Crafting With Us
              </h2>
              <p className="mx-auto max-w-md text-xs sm:text-sm text-[#5a527a] leading-relaxed">
                Our master design consultant has received your custom jewellery requirements and will contact you shortly on{' '}
                <span className="font-semibold text-[#241b52]">{formData.email}</span>.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-full bg-[#241b52] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#3a2e78] transition cursor-pointer"
                >
                  Submit Another Request
                </button>
                <Link
                  to="/shop"
                  className="rounded-full border border-[#d9d4f5] bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#241b52] hover:bg-[#eae8ff]/50 transition"
                >
                  Explore Ready Creations
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-[#eceaf6] bg-white p-5 sm:p-9 shadow-xs space-y-8"
            >
              <div className="border-b border-[#eceaf6] pb-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#6f57d2]">
                  Bespoke Consultation Form
                </p>
                <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#241b52] mt-0.5">
                  Tell Us About Your Dream Piece
                </h2>
              </div>

              {/* 1. Customer Contact Details */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#241b52]">
                  1. Your Contact Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Enter your name"
                      className="w-full h-10 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] px-3.5 text-xs text-[#241b52] placeholder:text-[#8b84a8] focus:border-[#6f57d2] focus:bg-white focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full h-10 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] px-3.5 text-xs text-[#241b52] placeholder:text-[#8b84a8] focus:border-[#6f57d2] focus:bg-white focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="max-w-md">
                  <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                    Phone / WhatsApp Number *
                  </label>
                  <PhoneInput
                    value={formData.phone}
                    onChange={(phone) => setFormData((p) => ({ ...p, phone }))}
                    countryCode={countryCode}
                    onCountryCodeChange={(code) => setCountryCode(code)}
                    placeholder="Phone number"
                    variant="lavender"
                    accentColor="#6f57d2"
                    buttonClassName="flex h-full items-center gap-1.5 px-3 text-xs font-medium text-[#241b52] hover:bg-[#eae8ff]/50 border-r border-[#dcd7f3] rounded-l-xl outline-none cursor-pointer select-none"
                    inputClassName="text-xs text-[#241b52] placeholder:text-[#8b84a8]"
                    className="h-10"
                    required
                  />
                </div>
              </div>

              {/* 2. Jewellery Specifications */}
              <div className="space-y-5 border-t border-[#eceaf6] pt-6">
                <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#241b52]">
                  2. Bespoke Specifications
                </h3>

                {/* Jewellery Types */}
                <div>
                  <label className="block text-xs font-semibold text-[#241b52] mb-2">
                    Jewellery Type(s) *
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {JEWELLERY_TYPES.map((typeName) => {
                      const active = selectedTypes.includes(typeName);
                      return (
                        <button
                          key={typeName}
                          type="button"
                          onClick={() => toggleType(typeName)}
                          className={`rounded-full border px-4 py-2 text-xs font-medium transition cursor-pointer ${
                            active
                              ? 'border-[#6f57d2] bg-[#241b52] text-white shadow-xs'
                              : 'border-[#dcd7f3] bg-[#fcfbff] text-[#241b52] hover:border-[#6f57d2] hover:bg-[#eae8ff]/50'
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
                        <label className="block text-xs font-semibold text-[#241b52] mb-2">
                          Preferred Stone *
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {stoneOptions.map((stone) => {
                            const active = formData.stoneType === stone;
                            return (
                              <button
                                key={stone}
                                type="button"
                                onClick={() => setFormData((p) => ({ ...p, stoneType: stone }))}
                                className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                                  active
                                    ? 'border-[#6f57d2] bg-[#eae8ff] text-[#241b52] font-semibold ring-1 ring-[#6f57d2]'
                                    : 'border-[#dcd7f3] bg-white text-[#5a527a] hover:border-[#6f57d2]'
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
                        <label className="block text-xs font-semibold text-[#241b52] mb-2">
                          Metal & Purity *
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {metalOptions.map((metal) => {
                            const active = formData.metalType === metal;
                            return (
                              <button
                                key={metal}
                                type="button"
                                onClick={() => setFormData((p) => ({ ...p, metalType: metal }))}
                                className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                                  active
                                    ? 'border-[#6f57d2] bg-[#eae8ff] text-[#241b52] font-semibold ring-1 ring-[#6f57d2]'
                                    : 'border-[#dcd7f3] bg-white text-[#5a527a] hover:border-[#6f57d2]'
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
                  <label className="block text-xs font-semibold text-[#241b52] mb-2">
                    Estimated Budget *
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {BUDGET_OPTIONS.map((budgetOption) => {
                      const active = formData.budget === budgetOption;
                      return (
                        <button
                          key={budgetOption}
                          type="button"
                          onClick={() => setFormData((p) => ({ ...p, budget: budgetOption }))}
                          className={`rounded-full border px-4 py-2 text-xs font-medium transition cursor-pointer ${
                            active
                              ? 'border-[#6f57d2] bg-[#241b52] text-white'
                              : 'border-[#dcd7f3] bg-[#fcfbff] text-[#5a527a] hover:border-[#6f57d2] hover:text-[#241b52]'
                          }`}
                        >
                          {budgetOption}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Inspiration Images & Notes */}
              <div className="space-y-4 border-t border-[#eceaf6] pt-6">
                <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#241b52]">
                  3. Inspiration Photos & Design Notes
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-[#241b52] mb-2">
                    Reference Images (Sketches, Photos, Screenshots)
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
                    className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition cursor-pointer ${
                      dragging
                        ? 'border-[#6f57d2] bg-[#eae8ff]/60'
                        : 'border-[#d6cff3] bg-[#faf9ff] hover:border-[#6f57d2]'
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
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eae8ff] text-[#6f57d2] mb-2">
                      <HiOutlineUpload className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-semibold text-[#241b52]">
                      Click or drag images here to upload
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
                            <div className="flex h-full items-center justify-center text-[#6f57d2]">
                              <HiOutlinePhotograph className="h-6 w-6" />
                            </div>
                          )}
                          {img.uploading && (
                            <div className="absolute inset-0 flex items-center justify-center bg-[#241b52]/55 text-[11px] font-medium text-white">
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
                            className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#241b52] shadow hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <HiOutlineX className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                    Additional Notes / Preferences
                  </label>
                  <textarea
                    rows={4}
                    value={formData.comments}
                    onChange={(e) => setFormData((p) => ({ ...p, comments: e.target.value }))}
                    placeholder="Share diamond cut, carat weight, engraving details, ring size, or target occasion date..."
                    className="w-full rounded-xl border border-[#dcd7f3] bg-[#fcfbff] p-3.5 text-xs text-[#241b52] placeholder:text-[#8b84a8] focus:border-[#6f57d2] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Submit Footer */}
              <div className="flex justify-center border-t border-[#eceaf6] pt-5">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center rounded-full bg-[#241b52] px-8 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#3a2e78] disabled:opacity-50 transition cursor-pointer"
                >
                  {submitting ? 'Submitting Inquiry…' : 'Submit Custom Design Request'}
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
