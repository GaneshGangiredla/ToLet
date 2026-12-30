/**
 * Format integer amount in Indian Rupees (e.g., ₹12,500)
 */
export function formatINR(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return 'Not specified';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

/**
 * Validate Indian 10-digit mobile number (starts with 6-9)
 */
export function isValidIndianMobile(phone) {
  if (!phone) return false;
  const cleaned = String(phone).replace(/[\s\-+()]/g, '').replace(/^91/, '').replace(/^0/, '');
  return /^[6-9]\d{9}$/.test(cleaned);
}

/**
 * Normalize Indian mobile number to 10 digits
 */
export function normalizeIndianMobile(phone) {
  if (!phone) return '';
  const cleaned = String(phone).replace(/[\s\-+()]/g, '').replace(/^91/, '').replace(/^0/, '');
  return /^[6-9]\d{9}$/.test(cleaned) ? cleaned : '';
}

/**
 * Validate 6-digit Indian PIN code
 */
export function isValidPinCode(pin) {
  return /^[1-9]\d{5}$/.test(String(pin || '').trim());
}

/**
 * Haversine distance in kilometers between two lat/lng points
 */
export function getDistanceKm(lat1, lon1, lat2, lon2) {
  if (
    lat1 === null || lat1 === undefined ||
    lon1 === null || lon1 === undefined ||
    lat2 === null || lat2 === undefined ||
    lon2 === null || lon2 === undefined
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistance(km) {
  if (km === null || km === undefined) return '';
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km.toFixed(1)} km away`;
}

export function formatRelativeDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays} days ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function validateImageFile(file) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return 'Only JPG, PNG, and WebP images are allowed.';
  }
  if (file.size > 5 * 1024 * 1024) {
    return 'Image size must be under 5 MB.';
  }
  return null;
}
