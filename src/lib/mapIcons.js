import L from 'leaflet';

export const ownerPinIcon = L.divIcon({
  className: 'rentradar-pin-owner',
  html: `
    <div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#0f62fe;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(15,98,254,0.4);">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
        <polyline points="9 22 9 12 15 12 15 22"></polyline>
      </svg>
    </div>
  `,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -34],
});

export const communityPinIcon = L.divIcon({
  className: 'rentradar-pin-community',
  html: `
    <div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#10b981;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(16,185,129,0.45);">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
        <circle cx="12" cy="13" r="4"></circle>
      </svg>
    </div>
  `,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -34],
});

export const userLocationIcon = L.divIcon({
  className: 'rentradar-pin-user',
  html: `
    <div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(37,99,235,0.22);"></div>
  `,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});
