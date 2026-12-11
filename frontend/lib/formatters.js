export function formatCurrencyINR(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatEventDate(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatRelativeHours(hours) {
  if (typeof hours !== 'number' || Number.isNaN(hours)) return '—';
  if (hours <= 0) return 'Event started';
  if (hours < 48) return `${hours.toFixed(1)}h left`;
  const days = Math.floor(hours / 24);
  const remHours = Math.round(hours % 24);
  return `${days}d ${remHours}h left`;
}

export function formatTimestamp(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}
