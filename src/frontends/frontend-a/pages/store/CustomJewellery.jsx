import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  HiOutlineX,
  HiCheckCircle,
  HiOutlineUser,
  HiOutlineMail,
  HiOutlinePhotograph,
} from 'react-icons/hi';
import { IoDiamondOutline, IoChatbubbleEllipsesOutline, IoWalletOutline } from 'react-icons/io5';
import { FiLayers } from 'react-icons/fi';
import { TbCurrencyRupee } from 'react-icons/tb';
import api from '../../../../shared/api/axios';
import { customInquiryAPI } from '../../../../shared/api/services';
import PhoneInput from '../../components/common/PhoneInput';
import Dropdown from '../../components/common/Dropdown';
import { useStoreSettings } from '../../contexts/StoreSettingsContext';

const DEFAULT_STONE_OPTIONS = [
  { value: 'Natural Diamond', label: 'Natural Diamond' },
  { value: 'Lab Grown Diamond', label: 'Lab Grown Diamond' },
];

const JEWELLERY_TYPES = [
  'Ring/Band',
  'Earrings',
  'Pendant',
  'Bracelets',
  'Necklace',
  'Other',
];

const METAL_OPTIONS = [
  { value: '9KT Gold', label: '9KT Gold' },
  { value: '14KT Gold', label: '14KT Gold' },
  { value: '18KT Gold', label: '18KT Gold' },
];

const BUDGET_OPTIONS = [
  { value: 'Under ₹25,000', label: 'Under ₹25,000' },
  { value: '₹25,000 - ₹50,000', label: '₹25,000 - ₹50,000' },
  { value: '₹50,000 - ₹1,00,000', label: '₹50,000 - ₹1,00,000' },
  { value: '₹1,00,000 - ₹2,50,000', label: '₹1,00,000 - ₹2,50,000' },
  { value: '₹2,50,000 - ₹5,00,000', label: '₹2,50,000 - ₹5,00,000' },
  { value: 'Above ₹5,00,000+', label: 'Above ₹5,00,000+' },
  { value: 'Flexible / Discuss Later', label: 'Flexible / Discuss Later' },
];

export default function CustomJewellery() {
  const { brandName } = useStoreSettings();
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
  const [selectedJewelleryTypes, setSelectedJewelleryTypes] = useState([]);
  const [stoneOptions, setStoneOptions] = useState(DEFAULT_STONE_OPTIONS);
  const [images, setImages] = useState([]); // array of { file, preview, url, key, uploading, progress, error }
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedInquiryId, setSubmittedInquiryId] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    document.title = `Design Your Own Jewellery | ${brandName}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [brandName]);

  // Fetch dynamic diamond types from lookup API
  useEffect(() => {
    let isMounted = true;
    const fetchDiamondTypes = async () => {
      try {
        const res = await api
          .get('/diamond-types/lookup')
          .catch(() => api.get('/diamond-types?limit=100'));
        const list = res.data?.data || [];
        if (Array.isArray(list) && list.length > 0 && isMounted) {
          const mapped = list
            .filter((item) => item && item.name && (!item.status || item.status === 'active'))
            .map((item) => ({
              value: item.name,
              label: item.name,
              id: item._id,
            }));
          if (mapped.length > 0) {
            setStoneOptions(mapped);
          }
        }
      } catch (err) {
        console.warn('Failed to load diamond types lookup:', err?.message);
      }
    };

    fetchDiamondTypes();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (field) => (e) => {
    const val = e.target ? e.target.value : e;
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const toggleJewelleryType = (type) => {
    setSelectedJewelleryTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  // ─── Direct Image Upload via Presigned URL ──────────────────────────────
  const uploadSingleImage = async (fileItem, index) => {
    const { file } = fileItem;
    const rawType = (file.type || '').split(';')[0].trim().toLowerCase();
    const contentType =
      rawType ||
      (/\.png$/i.test(file.name)
        ? 'image/png'
        : /\.webp$/i.test(file.name)
        ? 'image/webp'
        : 'image/jpeg');

    try {
      setImages((prev) =>
        prev.map((item, idx) => (idx === index ? { ...item, uploading: true, progress: 10 } : item))
      );

      // 1. Request presigned URL from backend
      const presignedRes = await api.post('/upload/presigned-url', {
        module: 'custom-inquiries',
        contentType,
      });

      const uploadData = presignedRes.data?.data;
      if (!uploadData?.uploadUrl || !uploadData?.key) {
        throw new Error('Could not get upload credentials');
      }

      const { uploadUrl, fileUrl, url, key } = uploadData;

      // 2. Direct PUT to Cloudflare R2
      await axios.put(uploadUrl, file, {
        headers: {
          'Content-Type': contentType,
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setImages((prev) =>
              prev.map((item, idx) =>
                idx === index ? { ...item, progress: Math.min(95, percent) } : item
              )
            );
          }
        },
      });

      const finalUrl = fileUrl || url;
      setImages((prev) =>
        prev.map((item, idx) =>
          idx === index
            ? { ...item, url: finalUrl, key, uploading: false, progress: 100 }
            : item
        )
      );
    } catch (err) {
      console.warn('Presigned upload failed; using local fallback:', err?.message);
      // Fallback: convert to base64 data URL so image is preserved
      try {
        const reader = new FileReader();
        reader.onloadend = () => {
          setImages((prev) =>
            prev.map((item, idx) =>
              idx === index
                ? { ...item, url: reader.result, key: `local-${Date.now()}`, uploading: false, progress: 100 }
                : item
            )
          );
        };
        reader.readAsDataURL(file);
      } catch {
        setImages((prev) =>
          prev.map((item, idx) =>
            idx === index
              ? { ...item, uploading: false, error: 'Upload failed' }
              : item
          )
        );
      }
    }
  };

  const handleFilesSelected = (fileList) => {
    if (!fileList || !fileList.length) return;
    const files = Array.from(fileList);

    const validFiles = files.filter((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`"${file.name}" is not an image file`);
        return false;
      }
      if (file.size > 12 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds 12MB limit`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    const newItems = validFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      url: '',
      key: '',
      uploading: false,
      progress: 0,
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2),
    }));

    const startIndex = images.length;
    setImages((prev) => [...prev, ...newItems]);

    // Automatically trigger upload for each new file
    newItems.forEach((item, offset) => {
      uploadSingleImage(item, startIndex + offset);
    });
  };

  const removeImage = async (indexToRemove) => {
    const itemToRemove = images[indexToRemove];
    if (!itemToRemove) return;

    if (itemToRemove.preview && itemToRemove.preview.startsWith('blob:')) {
      URL.revokeObjectURL(itemToRemove.preview);
    }
    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));

    // Delete from Cloudflare R2 if it was already uploaded
    const targetKey = itemToRemove.key;
    if (targetKey && !String(targetKey).startsWith('local-') && !String(targetKey).startsWith('blob:')) {
      try {
        await api.delete('/upload', {
          data: { key: targetKey },
        });
      } catch (err) {
        console.warn('Failed to delete reference image from Cloudflare R2:', err?.message);
      }
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  // ─── Submit Custom Inquiry ──────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Client-side validation
    if (!formData.name.trim()) {
      toast.error('Please enter your name');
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
    if (!formData.stoneType) {
      toast.error('Please select a stone type');
      return;
    }
    if (selectedJewelleryTypes.length === 0) {
      toast.error('Please select at least one jewellery type');
      return;
    }
    if (!formData.metalType) {
      toast.error('Please select a metal type');
      return;
    }
    if (!formData.budget) {
      toast.error('Please select a budget range');
      return;
    }

    // Check if any image is currently uploading
    const stillUploading = images.some((img) => img.uploading);
    if (stillUploading) {
      toast('Images are still uploading, please wait a moment...', { icon: '⏳' });
      return;
    }

    try {
      setIsSubmitting(true);

      const referenceImagesPayload = images
        .filter((img) => img.url)
        .map((img) => ({
          url: img.url,
          key: img.key || '',
        }));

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
          jewelryTypes: selectedJewelleryTypes,
          metalType: formData.metalType,
          budget: formData.budget,
          comments: formData.comments.trim(),
        },
        referenceImages: referenceImagesPayload,
      };

      const res = await customInquiryAPI.create(payload);
      const createdId = res.data?.data?._id || res.data?.data?.id || 'NEI-CUSTOM';
      setSubmittedInquiryId(createdId);
      setIsSubmitted(true);
      toast.success('Your custom jewellery design inquiry has been submitted!', {
        icon: '💍',
        duration: 5000,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Failed to submit custom inquiry:', err);
      toast.error(
        err.response?.data?.message || 'Failed to submit inquiry. Please try again or contact us.'
      );
    } finally {
      setIsSubmitting(false);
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
    setCountryCode('+91');
    setSelectedJewelleryTypes([]);
    setImages([]);
    setIsSubmitted(false);
    setSubmittedInquiryId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white">
      <SEO
        title="Bespoke Custom Jewellery Design | Handcrafted Heirloom Pieces"
        description={`Design one-of-a-kind bespoke jewellery, custom engagement rings, and personalised fine jewellery with ${brandName} master artisans.`}
        keywords={`custom jewellery, bespoke engagement ring, CAD jewellery design, handmade fine jewellery, ${brandName}`}
        type="website"
      />
      {/* ─── Header ─── */}
      <div className="pt-8 sm:pt-12 pb-4 px-4 sm:px-6 max-w-4xl mx-auto text-center">
        {/* Page Title matching Screenshot 1 */}
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-normal text-stone-900 tracking-tight leading-tight">
          Design Your Own Jewellery
        </h1>

        {/* Subtitle matching Screenshot 1 */}
        <p className="mt-3 text-xs sm:text-sm text-stone-600 max-w-2xl mx-auto leading-relaxed font-normal">
          Design your unique jewellery with {brandName}. Tailor every detail to your taste for a truly personal touch. Create the one-of-a-kind piece you&apos;ve always dreamed of.
        </p>
      </div>

      {/* ─── Form Container or Success View ─── */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-20 pt-4">
        {isSubmitted ? (
          /* ─── Confirmation Success Screen ─── */
          <div
            style={{
              borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 22%, #e7e5e4)',
              backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 4%, #ffffff)',
            }}
            className="relative mt-8 rounded-3xl border px-6 pb-8 pt-12 sm:px-12 sm:pb-10 sm:pt-12 text-center space-y-5 shadow-sm animate-fadeIn"
          >
            <div
              style={{
                backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 12%, #ffffff)',
                borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 35%, #ffffff)',
                color: 'var(--btn-primary-bg, #8b6f4e)',
              }}
              className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full border ring-4 ring-white flex items-center justify-center shadow-xs"
            >
              <HiCheckCircle className="w-9 h-9" />
            </div>

            <div className="space-y-2 max-w-lg mx-auto">
              <span
                style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                className="text-[10px] uppercase font-bold tracking-[0.25em]"
              >
                Inquiry Received
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl text-stone-900 font-normal">
                Thank You for Your Bespoke Vision
              </h2>
            </div>

            {/* Submission Summary Card */}
            <div
              style={{
                borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 20%, #e7e5e4)',
              }}
              className="max-w-lg mx-auto rounded-xl bg-white border shadow-2xs text-left divide-y divide-stone-100 px-5"
            >
              {[
                ...(submittedInquiryId ? [{ icon: FiLayers, label: 'Reference ID', value: String(submittedInquiryId).slice(-8).toUpperCase() }] : []),
                { icon: HiOutlineUser, label: 'Client', value: formData.name },
                {
                  icon: IoDiamondOutline,
                  label: 'Stone & Metal',
                  value: `${formData.stoneType} • ${formData.metalType}`,
                },
                {
                  icon: FiLayers,
                  label: 'Jewellery Type',
                  value: selectedJewelleryTypes.join(', '),
                },
                { icon: IoWalletOutline, label: 'Target Budget', value: formData.budget },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex justify-between items-center gap-4 py-3.5">
                  <div className="flex items-center gap-3 text-stone-600 text-xs sm:text-[13px] shrink-0">
                    <Icon
                      style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                      className="w-[17px] h-[17px] shrink-0"
                    />
                    <span>{label}</span>
                  </div>
                  <span className="font-semibold text-stone-900 text-xs sm:text-[13px] text-right">
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to="/shop"
                style={{
                  backgroundColor: 'var(--btn-primary-bg, #8c6536)',
                  color: 'var(--btn-primary-text, #ffffff)',
                }}
                className="w-full sm:w-auto px-7 py-3 rounded-lg btn-theme-primary text-xs font-bold tracking-[0.18em] uppercase transition shadow-sm hover:opacity-90"
              >
                EXPLORE COLLECTION
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="w-full sm:w-auto px-7 py-3 rounded-lg border border-stone-300 bg-white text-stone-700 text-xs font-bold tracking-[0.18em] uppercase hover:bg-stone-50 transition cursor-pointer"
              >
                SUBMIT ANOTHER DESIGN
              </button>
            </div>
          </div>
        ) : (
          /* ─── The Main Form (Matching Screenshot 1) ─── */
          <form onSubmit={handleSubmit} className="space-y-6 bg-white rounded-2xl sm:rounded-3xl border border-stone-200/90 shadow-sm p-5 sm:p-8 md:p-10">
            {/* ── Section 1: Your Details ── */}
            <div className="space-y-4">
              <div
                style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                className="flex items-center gap-2 pb-1"
              >
                <HiOutlineUser className="w-5 h-5" />
                <h3 className="text-sm sm:text-base font-bold text-stone-900 tracking-tight">
                  Your Details
                </h3>
              </div>

              {/* Row 1: Name & Email */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                {/* Name */}
                <div>
                  <label
                    htmlFor="custom-name"
                    className="block text-xs font-semibold text-stone-800 mb-1.5"
                  >
                    Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div
                      style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                      className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none"
                    >
                      <HiOutlineUser className="w-4 h-4" />
                    </div>
                    <input
                      id="custom-name"
                      type="text"
                      required
                      value={formData.name}
                      onChange={handleChange('name')}
                      placeholder="Enter your name"
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none input-theme-focus transition-all shadow-2xs"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="custom-email"
                    className="block text-xs font-semibold text-stone-800 mb-1.5"
                  >
                    Email <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div
                      style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                      className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none"
                    >
                      <HiOutlineMail className="w-4 h-4" />
                    </div>
                    <input
                      id="custom-email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={handleChange('email')}
                      placeholder="Enter your email"
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none input-theme-focus transition-all shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Phone Number & Stone Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                {/* Phone number */}
                <div>
                  <label
                    htmlFor="custom-phone"
                    className="block text-xs font-semibold text-stone-800 mb-1.5"
                  >
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <PhoneInput
                    id="custom-phone"
                    value={formData.phone}
                    onChange={(val) => setFormData((prev) => ({ ...prev, phone: val }))}
                    countryCode={countryCode}
                    onCountryCodeChange={setCountryCode}
                    placeholder="Enter phone number"
                    required
                    size="md"
                    className="rounded-xl border-stone-200 shadow-2xs"
                  />
                </div>

                {/* Stone type */}
                <div>
                  <label
                    htmlFor="custom-stone-type"
                    className="block text-xs font-semibold text-stone-800 mb-1.5"
                  >
                    Stone Type <span className="text-red-500">*</span>
                  </label>
                  <Dropdown
                    id="custom-stone-type"
                    value={formData.stoneType}
                    onChange={(val) => setFormData((prev) => ({ ...prev, stoneType: val }))}
                    options={stoneOptions}
                    placeholder="Select option"
                    prefixIcon={
                      <IoDiamondOutline
                        style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                        className="w-4 h-4"
                      />
                    }
                    size="md"
                    showDivider={false}
                    buttonClassName="w-full flex items-center justify-between h-11 px-3.5 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-900 hover:border-stone-300 focus:outline-none input-theme-focus transition-all cursor-pointer shadow-2xs"
                  />
                </div>
              </div>
            </div>

            {/* ── Section 2: Design Preferences ── */}
            <div className="space-y-4 pt-2">
              <div
                style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                className="flex items-center gap-2 pb-1"
              >
                <IoDiamondOutline className="w-5 h-5" />
                <h3 className="text-sm sm:text-base font-bold text-stone-900 tracking-tight">
                  Design Preferences
                </h3>
              </div>

              {/* Jewellery Type (Select one or more) as Pills */}
              <div>
                <label className="block text-xs font-semibold text-stone-800 mb-2">
                  Jewellery Type <span className="text-red-500">*</span> <span className="text-stone-400 font-normal">(Select one or more)</span>
                </label>
                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                  {JEWELLERY_TYPES.map((type) => {
                    const isChecked = selectedJewelleryTypes.includes(type);
                    return (
                      <label
                        key={type}
                        style={
                          isChecked
                            ? {
                                borderColor: 'var(--btn-primary-bg, #8b6f4e)',
                                backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 8%, #ffffff)',
                                color: 'var(--btn-primary-bg, #8b6f4e)',
                              }
                            : undefined
                        }
                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-medium cursor-pointer select-none transition-all input-theme-focus-within ${
                          isChecked
                            ? 'shadow-2xs font-semibold'
                            : 'border-stone-200/90 bg-white text-stone-700 hover:border-stone-300 shadow-2xs'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleJewelleryType(type)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              toggleJewelleryType(type);
                            }
                          }}
                          style={{ accentColor: 'var(--btn-primary-bg, #8b6f4e)' }}
                          className="w-3.5 h-3.5 rounded border-stone-300 cursor-pointer"
                        />
                        <span>{type}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Metal Type & Budget */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                {/* Metal Type */}
                <div>
                  <label
                    htmlFor="custom-metal-type"
                    className="block text-xs font-semibold text-stone-800 mb-1.5"
                  >
                    Metal Type <span className="text-red-500">*</span>
                  </label>
                  <Dropdown
                    id="custom-metal-type"
                    value={formData.metalType}
                    onChange={(val) => setFormData((prev) => ({ ...prev, metalType: val }))}
                    options={METAL_OPTIONS}
                    placeholder="Select metal type"
                    prefixIcon={
                      <FiLayers
                        style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                        className="w-4 h-4"
                      />
                    }
                    size="md"
                    showDivider={false}
                    buttonClassName="w-full flex items-center justify-between h-11 px-3.5 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-900 hover:border-stone-300 focus:outline-none input-theme-focus transition-all cursor-pointer shadow-2xs"
                  />
                </div>

                {/* Budget */}
                <div>
                  <label
                    htmlFor="custom-budget"
                    className="block text-xs font-semibold text-stone-800 mb-1.5"
                  >
                    Budget <span className="text-stone-400 font-normal">(Optional)</span>
                  </label>
                  <Dropdown
                    id="custom-budget"
                    value={formData.budget}
                    onChange={(val) => setFormData((prev) => ({ ...prev, budget: val }))}
                    options={BUDGET_OPTIONS}
                    placeholder="Select budget"
                    prefixIcon={
                      <TbCurrencyRupee
                        style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                        className="w-4 h-4"
                      />
                    }
                    size="md"
                    showDivider={false}
                    buttonClassName="w-full flex items-center justify-between h-11 px-3.5 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-900 hover:border-stone-300 focus:outline-none input-theme-focus transition-all cursor-pointer shadow-2xs"
                  />
                </div>
              </div>
            </div>

            {/* ── Section 3: Comments ── */}
            <div>
              <label
                htmlFor="custom-comments"
                className="block text-xs font-semibold text-stone-800 mb-1.5"
              >
                Comments
              </label>
              <div className="relative">
                <div
                  style={{ color: 'var(--btn-primary-bg, #8b6f4e)' }}
                  className="absolute top-3.5 left-3.5 pointer-events-none"
                >
                  <IoChatbubbleEllipsesOutline className="w-4 h-4" />
                </div>
                <textarea
                  id="custom-comments"
                  rows={3}
                  value={formData.comments}
                  onChange={handleChange('comments')}
                  placeholder="Tell us more about your dream design (e.g. style, occasion, inspiration, etc.)"
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none input-theme-focus transition-all resize-y shadow-2xs"
                />
              </div>
            </div>

            {/* ── Section 4: Upload Reference Images ── */}
            <div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />

              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  borderColor: isDragging
                    ? 'var(--btn-primary-bg, #8b6f4e)'
                    : 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 30%, #e7e5e4)',
                  backgroundColor: isDragging
                    ? 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 6%, #ffffff)'
                    : 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 3%, #ffffff)',
                }}
                className="w-full rounded-2xl border border-dashed transition-all duration-200 p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer select-none shadow-2xs hover:opacity-95"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    style={{
                      borderColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 22%, #e7e5e4)',
                      color: 'var(--btn-primary-bg, #8b6f4e)',
                    }}
                    className="w-10 h-10 rounded-xl bg-white border flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <HiOutlinePhotograph className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-stone-900">
                      Upload Reference Images
                    </h4>
                    <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5 truncate">
                      Drag &amp; drop or click to upload (JPG, PNG, WebP)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--btn-primary-bg, #8b6f4e) 12%, #ffffff)',
                    color: 'var(--btn-primary-bg, #8b6f4e)',
                  }}
                  className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full hover:opacity-85 text-xs font-semibold tracking-wide transition-opacity shrink-0 shadow-2xs cursor-pointer"
                >
                  Choose Files
                </button>
              </div>

              {/* Uploaded Images Preview Grid */}
              {images.length > 0 && (
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {images.map((img, idx) => (
                    <div
                      key={idx}
                      className="relative group rounded-xl border border-stone-200 bg-stone-50 overflow-hidden shadow-2xs"
                    >
                      <div className="aspect-square w-full overflow-hidden bg-stone-100 relative">
                        <img
                          src={img.preview || img.url}
                          alt={img.name || `Reference ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {img.uploading && (
                          <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white text-[11px] font-medium p-2">
                            <span>Uploading {img.progress}%</span>
                            <div className="w-3/4 h-1 bg-white/30 rounded-full mt-1.5 overflow-hidden">
                              <div
                                className="h-full bg-white transition-all duration-200"
                                style={{ width: `${img.progress}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeImage(idx);
                        }}
                        aria-label="Remove image"
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center shadow-md transition-all cursor-pointer opacity-90 group-hover:opacity-100"
                      >
                        <HiOutlineX className="w-3.5 h-3.5" />
                      </button>

                      {/* Filename caption */}
                      <div className="p-1.5 text-[10px] text-stone-600 truncate bg-white border-t border-stone-100">
                        {img.name || `Reference ${idx + 1}`}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ── Submit Button ── */}
            <div className="flex justify-center pt-2 sm:pt-4">
              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  backgroundColor: 'var(--btn-primary-bg, #8c6536)',
                  color: 'var(--btn-primary-text, #ffffff)',
                }}
                className="w-full sm:w-auto min-w-[200px] px-12 py-3.5 rounded-xl btn-theme-primary text-xs font-bold tracking-[0.2em] uppercase active:scale-95 transition-all shadow-md hover:opacity-90 hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? 'SUBMITTING...' : 'SUBMIT'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
