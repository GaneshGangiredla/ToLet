import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import { DEFAULT_MAP_CENTER } from '../lib/constants';
import { ownerPinIcon, communityPinIcon } from '../lib/mapIcons';

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6))
      );
    },
  });
  return null;
}

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, Math.max(map.getZoom(), 15), { animate: true });
    }
  }, [center, map]);
  return null;
}

export default function MapPicker({
  latitude,
  longitude,
  onChange,
  variant = 'owner',
  height = '280px',
}) {
  const hasCoords =
    latitude !== null &&
    latitude !== undefined &&
    longitude !== null &&
    longitude !== undefined &&
    !Number.isNaN(Number(latitude)) &&
    !Number.isNaN(Number(longitude));

  const center = hasCoords ? [Number(latitude), Number(longitude)] : DEFAULT_MAP_CENTER;
  const icon = variant === 'community' ? communityPinIcon : ownerPinIcon;

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200" style={{ height }}>
      <MapContainer
        center={center}
        zoom={hasCoords ? 16 : 12}
        className="w-full h-full"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onSelect={onChange} />
        {hasCoords && (
          <>
            <RecenterMap center={center} />
            <Marker position={center} icon={icon} />
          </>
        )}
      </MapContainer>
    </div>
  );
}
