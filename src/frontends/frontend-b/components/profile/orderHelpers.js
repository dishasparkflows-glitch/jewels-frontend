import {
  HiOutlineCheckCircle,
  HiOutlineClock,
  HiOutlineRefresh,
  HiOutlineTruck,
  HiOutlineXCircle,
} from 'react-icons/hi';
import { getProductPrimaryImage } from '../../../../shared/utils/media';

export function formatOrderDateTime(val) {
  if (!val) return '';
  try {
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return '';
    const datePart = d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timePart = d
      .toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
      .toUpperCase();
    return `${datePart}, ${timePart}`;
  } catch {
    return '';
  }
}

export function resolveOrderItemImage(item) {
  const refDoc = item?.refId && typeof item.refId === 'object' ? item.refId : null;
  return getProductPrimaryImage(refDoc) || '';
}

export function resolveOrderItemSku(item) {
  const refDoc = item?.refId && typeof item.refId === 'object' ? item.refId : null;
  return item?.sku || refDoc?.basicInfo?.sku || '';
}

export function getStatusBadgeMeta(status) {
  const s = String(status || 'pending').toLowerCase();
  if (['delivered', 'completed'].includes(s)) {
    return {
      label: 'Delivered',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Icon: HiOutlineCheckCircle,
    };
  }
  if (['cancelled', 'failed', 'refunded'].includes(s)) {
    return {
      label: s === 'refunded' ? 'Refunded' : 'Cancelled',
      className: 'bg-rose-50 text-rose-700 border-rose-200',
      Icon: HiOutlineXCircle,
    };
  }
  if (s === 'return_requested') {
    return {
      label: 'Return Requested',
      className: 'bg-amber-50 text-amber-700 border-amber-200',
      Icon: HiOutlineRefresh,
    };
  }
  if (s === 'returned') {
    return {
      label: 'Returned',
      className: 'bg-orange-50 text-orange-700 border-orange-200',
      Icon: HiOutlineRefresh,
    };
  }
  if (['shipped', 'out_for_delivery'].includes(s)) {
    return {
      label: s === 'out_for_delivery' ? 'Out for Delivery' : 'Shipped',
      className: 'bg-sky-50 text-sky-700 border-sky-200',
      Icon: HiOutlineTruck,
    };
  }
  if (['processing', 'accepted', 'confirmed'].includes(s)) {
    return {
      label: s === 'accepted' ? 'Accepted' : 'Processing',
      className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      Icon: HiOutlineRefresh,
    };
  }
  return {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    Icon: HiOutlineClock,
  };
}
