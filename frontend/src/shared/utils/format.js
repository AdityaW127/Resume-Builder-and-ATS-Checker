const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2023-08-01..." -> "Aug 2023" (no timezone shifting: only the date part is read). */
export function formatMonthYear(value) {
  const m = /^(\d{4})-(\d{2})/.exec(value ?? '');
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
}

export function formatRange(start, end, current) {
  const s = formatMonthYear(start);
  const e = current ? 'Present' : formatMonthYear(end);
  return s && e ? `${s} – ${e}` : s || e;
}

export function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
