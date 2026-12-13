const RETURN_STATUS_META = {
  requested: {
    label: 'Return Requested',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  approved: {
    label: 'Return Approved',
    className: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  pickup_scheduled: {
    label: 'Pickup Scheduled',
    className: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  in_transit: {
    label: 'In Transit',
    className: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  received: {
    label: 'Received at Hub',
    className: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  inspected: {
    label: 'Quality Checked',
    className: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  completed: {
    label: 'Return Completed',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  rejected: {
    label: 'Return Rejected',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  cancelled: {
    label: 'Return Cancelled',
    className: 'bg-stone-100 text-stone-600 border-stone-200',
  },
};

export function getReturnStatusMeta(status = 'requested') {
  const key = String(status || 'requested').toLowerCase();
  return (
    RETURN_STATUS_META[key] || {
      label: key
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' '),
      className: 'bg-stone-100 text-stone-700 border-stone-200',
    }
  );
}
