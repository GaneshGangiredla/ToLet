/**
 * Browser Geolocation + OpenStreetMap Nominatim Geocoding (Zero-cost, no API key)
 */

export function getCurrentGPSPosition() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        let message = 'Unable to detect location.';
        if (error.code === error.PERMISSION_DENIED) {
          message = 'Location permission denied. You can pin your location manually on the map.';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          message = 'Location information unavailable. Please select on the map.';
        } else if (error.code === error.TIMEOUT) {
          message = 'Location request timed out. Please try again or pick on the map.';
        }
        reject(new Error(message));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}

export async function reverseGeocode(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&addressdetails=1`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) throw new Error('Reverse geocoding failed');
    const data = await res.json();
    const addr = data.address || {};

    const area =
      addr.suburb ||
      addr.neighbourhood ||
      addr.residential ||
      addr.quarter ||
      addr.village ||
      addr.town ||
      '';
    const city = addr.city || addr.town || addr.state_district || addr.county || '';
    const state = addr.state || '';
    const pin_code = addr.postcode || '';
    const approximate_address = [area, city, state].filter(Boolean).join(', ') || data.display_name || '';

    return {
      approximate_address,
      complete_address: data.display_name || approximate_address,
      area,
      city,
      state,
      pin_code: pin_code.replace(/\s+/g, '').slice(0, 6),
    };
  } catch {
    return {
      approximate_address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      complete_address: '',
      area: '',
      city: '',
      state: '',
      pin_code: '',
    };
  }
}

export async function forwardGeocode(query) {
  if (!query || !query.trim()) return [];
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=5&q=${encodeURIComponent(query.trim())}`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) return [];
    const results = await res.json();
    return results.map((item) => ({
      display_name: item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
    }));
  } catch {
    return [];
  }
}
