/**
 * Formats a Date or date-like value as a local YYYY-MM-DD string.
 */
export const formatDateToISO = (date = new Date()) => {
  if (!date || Number.isNaN(new Date(date).getTime())) return '';
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
