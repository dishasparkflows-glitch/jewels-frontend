import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  HiOutlineCheck,
  HiOutlineEye,
  HiOutlineLocationMarker,
  HiOutlinePhotograph,
  HiOutlineRefresh,
  HiOutlineShoppingBag,
  HiOutlineTrash,
  HiOutlineX,
} from 'react-icons/hi';
import { returnsAPI, uploadAPI } from '../api/services';
import { formatInr, getProductPrimaryImage } from '../utils/media';

const RETURN_REASONS = [
  'Size / Fit issue',
  'Damaged or defective item',
  'Wrong item received',
  'Quality did not match expectation',
  'Product looks different from images',
  'Other',
];

const THEME_STYLES = {
  violet: {
    headerBg: 'bg-[#241b52]',
    titleText: 'text-[#241b52]',
    mutedText: 'text-[#5a527a]',
    border: 'border-[#eceaf6]',
    inputBorder: 'border-[#dcd7f3] focus:border-[#6f57d2]',
    softBg: 'bg-[#faf9ff]',
    activeChip: 'border-[#241b52] bg-[#241b52] text-white',
    idleChip: 'border-[#dcd7f3] bg-white text-[#241b52] hover:border-[#6f57d2]',
    submitBtn: 'bg-[#241b52] hover:bg-[#3a2e78] text-white',
    checkOn: 'border-[#6f57d2] bg-[#6f57d2] text-white',
  },
  navy: {
    headerBg: 'bg-[#2c2c54]',
    titleText: 'text-[#2c2c54]',
    mutedText: 'text-[#5a527a]',
    border: 'border-[#eceaf6]',
    inputBorder: 'border-[#dcd7f3] focus:border-[#2c2c54]',
    softBg: 'bg-[#faf9ff]',
    activeChip: 'border-[#2c2c54] bg-[#2c2c54] text-white',
    idleChip: 'border-[#dcd7f3] bg-white text-[#2c2c54] hover:border-[#2c2c54]',
    submitBtn: 'bg-[#2c2c54] hover:bg-[#3a2e78] text-white',
    checkOn: 'border-[#2c2c54] bg-[#2c2c54] text-white',
  },
  bronze: {
    headerBg: 'bg-[#6f4e2a]',
    titleText: 'text-stone-900',
    mutedText: 'text-stone-500',
    border: 'border-stone-200',
    inputBorder: 'border-stone-300 focus:border-[#8b6f4e]',
    softBg: 'bg-[#faf7f2]',
    activeChip: 'border-[#8b6f4e] bg-[#8b6f4e] text-white',
    idleChip: 'border-stone-200 bg-white text-stone-700 hover:border-[#8b6f4e]',
    submitBtn: 'bg-[#8c6536] hover:bg-[#75532b] text-white',
    checkOn: 'border-[#8b6f4e] bg-[#8b6f4e] text-white',
  },
};

export default function ReturnRequestModal({
  order,
  onClose,
  onSubmitted,
  theme = 'navy',
}) {
  const palette = THEME_STYLES[theme] || THEME_STYLES.navy;
  const orderItems = useMemo(
    () => (Array.isArray(order?.items) ? order.items : []),
    [order?.items]
  );

  const [selectedMap, setSelectedMap] = useState({});
  const [reason, setReason] = useState(RETURN_REASONS[0]);
  const [comments, setComments] = useState('');
  const [uploadedImages, setUploadedImages] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const fileInputRef = useRef(null);
  const [pickupAddress, setPickupAddress] = useState({
    fullName: '',
    phone: '',
    countryCode: '+91',
    addressLine: '',
    apartment: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!order) return;
    const initial = {};
    orderItems.forEach((it, idx) => {
      const key = String(it._id || idx);
      initial[key] = { selected: true, quantity: Math.max(1, Number(it.quantity) || 1) };
    });
    setSelectedMap(initial);

    const addr = order.shippingAddress || {};
    setPickupAddress({
      fullName:
        addr.fullName ||
        `${order.customer?.firstName || ''} ${order.customer?.lastName || ''}`.trim(),
      phone: addr.phone || order.customer?.phone || '',
      countryCode: addr.countryCode || order.customer?.countryCode || '+91',
      addressLine: addr.addressLine || '',
      apartment: addr.apartment || '',
      city: addr.city || '',
      state: addr.state || '',
      postalCode: addr.postalCode || '',
      country: addr.country || 'India',
    });
    setReason(RETURN_REASONS[0]);
    setComments('');
    setUploadedImages([]);
    setPreviewImage(null);
  }, [order, orderItems]);

  const selectedItems = useMemo(() => {
    return orderItems
      .map((it, idx) => {
        const key = String(it._id || idx);
        const state = selectedMap[key];
        if (!state?.selected) return null;
        return { item: it, key, qty: state.quantity || 1 };
      })
      .filter(Boolean);
  }, [orderItems, selectedMap]);

  const estimatedRefund = useMemo(() => {
    return selectedItems.reduce(
      (sum, entry) => sum + (Number(entry.item?.price) || 0) * (Number(entry.qty) || 1),
      0
    );
  }, [selectedItems]);

  if (!order) return null;

  const toggleItem = (key) => {
    setSelectedMap((prev) => ({
      ...prev,
      [key]: {
        selected: !prev[key]?.selected,
        quantity: prev[key]?.quantity || 1,
      },
    }));
  };

  const updateQty = (key, maxQty, delta) => {
    setSelectedMap((prev) => {
      const curr = prev[key]?.quantity || 1;
      const next = Math.min(maxQty, Math.max(1, curr + delta));
      return {
        ...prev,
        [key]: { ...prev[key], selected: true, quantity: next },
      };
    });
  };

  const handleImageSelect = async (e) => {
    const rawFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (!rawFiles.length) return;

    const remainingSlots = 5 - uploadedImages.length;
    if (remainingSlots <= 0) {
      toast.error('You can upload up to 5 images per return request.');
      return;
    }

    const validFiles = [];
    for (const file of rawFiles.slice(0, remainingSlots)) {
      if (!String(file.type || '').startsWith('image/')) {
        toast.error(`${file.name} is not a supported image file.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds the 5MB limit.`);
        continue;
      }
      validFiles.push(file);
    }

    if (!validFiles.length) return;

    try {
      setUploadingImages(true);
      const uploaded = await uploadAPI.uploadImages(validFiles, 'returns');
      setUploadedImages((prev) => [...prev, ...uploaded].slice(0, 5));
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to upload image(s)');
    } finally {
      setUploadingImages(false);
    }
  };

  const handleRemoveImage = async (idx) => {
    const target = uploadedImages[idx];
    setUploadedImages((prev) => prev.filter((_, i) => i !== idx));
    if (target?.key) {
      uploadAPI.deleteFile(target.key).catch(() => {});
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (uploadingImages) {
      toast.error('Please wait for image upload to finish.');
      return;
    }
    if (selectedItems.length === 0) {
      toast.error('Please select at least one item to return.');
      return;
    }
    if (!pickupAddress.addressLine.trim() || !pickupAddress.city.trim() || !pickupAddress.postalCode.trim()) {
      toast.error('Please enter your pickup address line, city, and postal code.');
      return;
    }
    if (!pickupAddress.phone.trim()) {
      toast.error('Please provide a contact phone number for pickup.');
      return;
    }

    const combinedReason = comments.trim()
      ? `${reason}: ${comments.trim()}`
      : reason;

    try {
      setSubmitting(true);
      const res = await returnsAPI.create({
        orderId: order._id || order.id,
        reason: combinedReason,
        pickupAddress,
        images: uploadedImages,
        items: selectedItems.map(({ item, qty }) => ({
          orderItemId: item._id,
          productId: item.refId?._id || item.refId,
          quantity: qty,
          reason: combinedReason,
        })),
      });
      const created = res?.data?.data || res?.data;
      toast.success(
        created?.returnNumber
          ? `Return request submitted (${created.returnNumber})`
          : 'Return request submitted successfully'
      );
      onSubmitted?.(created);
      onClose?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not submit return request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Request Order Return"
      onClick={() => !submitting && onClose?.()}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border ${palette.border} bg-white shadow-2xl`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between ${palette.headerBg} px-5 py-4 text-white shrink-0`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <HiOutlineRefresh className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-semibold leading-tight">
                Request Return
              </h3>
              <p className="font-mono text-xs text-white/75 truncate">
                Order #{order.orderNumber || String(order._id || '').slice(-6).toUpperCase()}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => onClose?.()}
            aria-label="Close return modal"
            className="rounded-full p-1.5 text-white/75 hover:bg-white/10 hover:text-white transition cursor-pointer disabled:opacity-50"
          >
            <HiOutlineX className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5">
          {/* Items to Return */}
          <div>
            <p className={`text-xs font-bold uppercase tracking-wider ${palette.titleText} mb-2`}>
              Select Items to Return ({selectedItems.length}/{orderItems.length})
            </p>
            <div className="space-y-2">
              {orderItems.map((it, idx) => {
                const key = String(it._id || idx);
                const state = selectedMap[key] || { selected: false, quantity: 1 };
                const maxQty = Math.max(1, Number(it.quantity) || 1);
                const refDoc = it.refId && typeof it.refId === 'object' ? it.refId : null;
                const imgUrl = getProductPrimaryImage(refDoc);

                return (
                  <div
                    key={key}
                    onClick={() => toggleItem(key)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition cursor-pointer ${
                      state.selected
                        ? `${palette.border} ${palette.softBg}`
                        : `${palette.border} bg-white opacity-70 hover:opacity-100`
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition ${
                          state.selected
                            ? palette.checkOn
                            : 'border-stone-300 bg-white text-transparent'
                        }`}
                      >
                        <HiOutlineCheck className="h-3 w-3" />
                      </span>

                      <div className={`h-11 w-11 shrink-0 overflow-hidden rounded-lg border ${palette.border} bg-white p-1 flex items-center justify-center`}>
                        {imgUrl ? (
                          <img src={imgUrl} alt={it.title} className="h-full w-full object-contain" />
                        ) : (
                          <HiOutlineShoppingBag className="h-4 w-4 text-stone-400" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-xs font-semibold ${palette.titleText}`}>
                          {it.title}
                        </p>
                        <p className={`text-[11px] ${palette.mutedText}`}>
                          {formatInr(it.price || 0)} &middot; Qty: {maxQty}
                        </p>
                      </div>
                    </div>

                    {maxQty > 1 && state.selected && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className={`flex items-center gap-1.5 rounded-lg border ${palette.border} bg-white px-2 py-1 text-xs`}
                      >
                        <button
                          type="button"
                          onClick={() => updateQty(key, maxQty, -1)}
                          className="px-1 font-bold hover:opacity-70 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="min-w-[16px] text-center font-semibold">{state.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(key, maxQty, 1)}
                          className="px-1 font-bold hover:opacity-70 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Return Reason */}
          <div>
            <label className={`block text-xs font-bold uppercase tracking-wider ${palette.titleText} mb-2`}>
              Reason for Return *
            </label>
            <div className="flex flex-wrap gap-2 mb-2.5">
              {RETURN_REASONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setReason(opt)}
                  className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                    reason === opt ? palette.activeChip : palette.idleChip
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Optional: describe any sizing, finish, or packaging details..."
              className={`w-full rounded-xl border ${palette.inputBorder} px-3 py-2 text-xs ${palette.titleText} focus:outline-none resize-none`}
            />
          </div>

          {/* Upload Images (Optional, up to 5) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className={`text-xs font-bold uppercase tracking-wider ${palette.titleText}`}>
                Upload Photos (Optional)
              </label>
              <span className={`text-[11px] ${palette.mutedText}`}>
                {uploadedImages.length}/5 uploaded
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              onChange={handleImageSelect}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2.5">
              {uploadedImages.map((img, idx) => (
                <div
                  key={img.key || img.url || idx}
                  className={`group relative h-16 w-16 overflow-hidden rounded-xl border ${palette.border} bg-white shrink-0`}
                >
                  <img
                    src={img.url}
                    alt={`Return proof ${idx + 1}`}
                    onClick={() => setPreviewImage({ url: img.url, label: `Uploaded Photo ${idx + 1}` })}
                    className="h-full w-full object-cover cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setPreviewImage({ url: img.url, label: `Uploaded Photo ${idx + 1}` })}
                    aria-label="Preview uploaded image"
                    title="Preview image"
                    className="absolute left-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white hover:bg-[#2c2c54] transition cursor-pointer"
                  >
                    <HiOutlineEye className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    aria-label="Remove uploaded image"
                    title="Remove image"
                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white hover:bg-rose-600 transition cursor-pointer"
                  >
                    <HiOutlineTrash className="h-3 w-3" />
                  </button>
                </div>
              ))}

              {uploadedImages.length < 5 && (
                <button
                  type="button"
                  disabled={uploadingImages}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex h-16 min-w-[140px] flex-1 items-center justify-center gap-2 rounded-xl border border-dashed ${palette.inputBorder} ${palette.softBg} px-3 text-xs font-medium ${palette.mutedText} hover:opacity-85 disabled:opacity-60 transition cursor-pointer`}
                >
                  {uploadingImages ? (
                    <>
                      <HiOutlineRefresh className="h-4 w-4 animate-spin" />
                      <span>Uploading…</span>
                    </>
                  ) : (
                    <>
                      <HiOutlinePhotograph className="h-4.5 w-4.5 shrink-0" />
                      <span>Upload Images (JPG, PNG, WEBP)</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Pickup Address */}
          <div className={`rounded-xl border ${palette.border} ${palette.softBg} p-3.5 space-y-2.5`}>
            <div className="flex items-center gap-1.5">
              <HiOutlineLocationMarker className={`h-4 w-4 ${palette.mutedText}`} />
              <span className={`text-xs font-bold uppercase tracking-wider ${palette.titleText}`}>
                Pickup Address
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                required
                value={pickupAddress.fullName}
                onChange={(e) => setPickupAddress((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Contact Full Name *"
                className={`h-9 rounded-lg border bg-white px-3 ${palette.inputBorder} focus:outline-none`}
              />
              <input
                type="text"
                required
                value={pickupAddress.phone}
                onChange={(e) => setPickupAddress((p) => ({ ...p, phone: e.target.value }))}
                placeholder="Pickup Phone *"
                className={`h-9 rounded-lg border bg-white px-3 ${palette.inputBorder} focus:outline-none`}
              />
              <input
                type="text"
                required
                value={pickupAddress.addressLine}
                onChange={(e) => setPickupAddress((p) => ({ ...p, addressLine: e.target.value }))}
                placeholder="Address Line *"
                className={`sm:col-span-2 h-9 rounded-lg border bg-white px-3 ${palette.inputBorder} focus:outline-none`}
              />
              <input
                type="text"
                required
                value={pickupAddress.city}
                onChange={(e) => setPickupAddress((p) => ({ ...p, city: e.target.value }))}
                placeholder="City *"
                className={`h-9 rounded-lg border bg-white px-3 ${palette.inputBorder} focus:outline-none`}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={pickupAddress.state}
                  onChange={(e) => setPickupAddress((p) => ({ ...p, state: e.target.value }))}
                  placeholder="State"
                  className={`h-9 rounded-lg border bg-white px-3 ${palette.inputBorder} focus:outline-none`}
                />
                <input
                  type="text"
                  required
                  value={pickupAddress.postalCode}
                  onChange={(e) => setPickupAddress((p) => ({ ...p, postalCode: e.target.value }))}
                  placeholder="PIN Code *"
                  className={`h-9 rounded-lg border bg-white px-3 ${palette.inputBorder} focus:outline-none`}
                />
              </div>
            </div>
          </div>

          {/* Estimated Refund + Submit */}
          <div className={`flex flex-wrap items-center justify-between gap-3 border-t ${palette.border} pt-4`}>
            <div>
              <span className={`block text-[11px] ${palette.mutedText}`}>Estimated Refund</span>
              <span className={`text-sm font-bold ${palette.titleText} tabular-nums`}>
                {formatInr(estimatedRefund)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => onClose?.()}
                className={`rounded-full border px-4 py-2 text-xs font-semibold ${palette.idleChip} cursor-pointer disabled:opacity-50`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploadingImages || selectedItems.length === 0}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold ${palette.submitBtn} disabled:opacity-50 cursor-pointer transition`}
              >
                <HiOutlineRefresh className={`h-4 w-4 ${submitting ? 'animate-spin' : ''}`} />
                <span>{submitting ? 'Submitting…' : 'Submit Return Request'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full flex flex-col items-center"
          >
            <div className="mb-2.5 flex w-full items-center justify-between text-white">
              <span className="text-xs font-semibold tracking-wide">
                {previewImage.label}
              </span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                aria-label="Close image preview"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition cursor-pointer"
              >
                <HiOutlineX className="h-4 w-4" />
              </button>
            </div>
            <img
              src={previewImage.url}
              alt={previewImage.label}
              className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl bg-black/20"
            />
          </div>
        </div>
      )}
    </div>
  );
}
