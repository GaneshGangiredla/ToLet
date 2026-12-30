import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import {
  LocateFixed,
  Search,
  BadgeCheck,
  Camera,
  Home,
  ShieldAlert,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DEFAULT_MAP_CENTER, RADIUS_OPTIONS_KM } from '../lib/constants';
import { ownerPinIcon, communityPinIcon, userLocationIcon } from '../lib/mapIcons';
import { formatINR, getDistanceKm, formatDistance } from '../lib/formatters';
import { getCurrentGPSPosition, forwardGeocode } from '../lib/geocoding';

function FlyToCenter({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || 13, { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

export default function MapPage() {
  const [ownerListings, setOwnerListings] = useState([]);
  const [communityListings, setCommunityListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'owner' | 'community' | 'verified' | 'available'
  const [radiusKm, setRadiusKm] = useState(10);
  const [userPos, setUserPos] = useState(null);
  const [mapCenter, setMapCenter] = useState(DEFAULT_MAP_CENTER);
  const [mapZoom, setMapZoom] = useState(12);
  const [searchQuery, setSearchQuery] = useState('');
  const [gpsStatus, setGpsStatus] = useState('');

  useEffect(() => {
    async function loadMapData() {
      if (!isSupabaseConfigured || !supabase) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const [propRes, commRes] = await Promise.all([
        supabase
          .from('properties')
          .select('id, title, category, monthly_rent, status, is_verified, area, city, latitude, longitude, property_images(image_url, is_primary)')
          .in('status', ['available', 'rented'])
          .not('latitude', 'is', null)
          .not('longitude', 'is', null)
          .limit(300),
        // Uses public_community_discoveries view so unverified phone numbers are never exposed
        supabase
          .from('public_community_discoveries')
          .select('*')
          .not('latitude', 'is', null)
          .not('longitude', 'is', null)
          .limit(200),
      ]);

      setOwnerListings(propRes.data || []);
      setCommunityListings(commRes.data || []);
      setLoading(false);
    }
    loadMapData();
  }, []);

  async function detectUserGPS() {
    setGpsStatus('Detecting GPS...');
    try {
      const coords = await getCurrentGPSPosition();
      const pos = [coords.latitude, coords.longitude];
      setUserPos(pos);
      setMapCenter(pos);
      setMapZoom(14);
      setGpsStatus('Showing rentals near your current location');
    } catch (err) {
      setGpsStatus(err.message);
    }
  }

  async function handleLocationSearch(e) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const results = await forwardGeocode(searchQuery);
    if (results.length > 0) {
      const pos = [results[0].lat, results[0].lng];
      setUserPos(pos);
      setMapCenter(pos);
      setMapZoom(13);
      setGpsStatus(`Centered on: ${results[0].display_name.split(',').slice(0, 2).join(', ')}`);
    } else {
      setGpsStatus('Location not found in India. Try another area or PIN code.');
    }
  }

  const visibleMarkers = useMemo(() => {
    const items = [];

    if (filterType !== 'community') {
      for (const p of ownerListings) {
        if (filterType === 'verified' && !p.is_verified) continue;
        if (filterType === 'available' && p.status !== 'available') continue;
        const dist = userPos
          ? getDistanceKm(userPos[0], userPos[1], p.latitude, p.longitude)
          : null;
        if (userPos && dist !== null && dist > radiusKm) continue;
        const thumb =
          p.property_images?.find((i) => i.is_primary)?.image_url ||
          p.property_images?.[0]?.image_url ||
          null;
        items.push({
          key: `owner-${p.id}`,
          kind: 'owner',
          id: p.id,
          title: p.title,
          rent: p.monthly_rent,
          category: p.category,
          area: [p.area, p.city].filter(Boolean).join(', '),
          lat: p.latitude,
          lng: p.longitude,
          image: thumb,
          isVerified: p.is_verified,
          status: p.status,
          distanceKm: dist,
        });
      }
    }

    if (filterType === 'all' || filterType === 'community') {
      for (const c of communityListings) {
        const dist = userPos
          ? getDistanceKm(userPos[0], userPos[1], c.latitude, c.longitude)
          : null;
        if (userPos && dist !== null && dist > radiusKm) continue;
        items.push({
          key: `comm-${c.id}`,
          kind: 'community',
          id: c.promoted_property_id || c.id,
          isPromoted: Boolean(c.promoted_property_id),
          title: c.detected_bhk
            ? `${c.detected_bhk} TO-LET Board`
            : `${c.detected_property_type || 'Rental'} TO-LET Discovery`,
          rent: c.detected_rent,
          category: c.detected_property_type || 'Community Discovery',
          area: c.approximate_address || [c.area, c.city].filter(Boolean).join(', '),
          lat: c.latitude,
          lng: c.longitude,
          image: c.image_url,
          isVerified: false,
          distanceKm: dist,
        });
      }
    }

    return items;
  }, [ownerListings, communityListings, filterType, userPos, radiusKm]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Interactive Rental Discovery Map
          </h1>
          <p className="text-sm text-slate-500">
            Blue pins = Direct Owner Listings • Green pins = Community TO-LET Discoveries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleLocationSearch} className="flex items-center gap-1.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to city, area, PIN..."
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm bg-white w-52 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              Go
            </button>
          </form>

          <button
            type="button"
            onClick={detectUserGPS}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            <LocateFixed className="w-4 h-4" />
            Near Me (GPS)
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All Properties' },
            { id: 'owner', label: 'Owner Listings' },
            { id: 'community', label: 'Community Discoveries' },
            { id: 'verified', label: 'Verified Properties' },
            { id: 'available', label: 'Available Properties' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterType === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-slate-600">Radius:</span>
          {RADIUS_OPTIONS_KM.map((km) => (
            <button
              key={km}
              type="button"
              onClick={() => setRadiusKm(km)}
              className={`px-2.5 py-1 rounded-lg font-semibold ${
                radiusKm === km
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {km} KM
            </button>
          ))}
        </div>
      </div>

      {gpsStatus && (
        <p className="text-xs font-medium text-blue-700 mb-3">{gpsStatus}</p>
      )}

      {/* Map Container */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm h-[540px] bg-slate-100">
        {loading ? (
          <div className="w-full h-full flex items-center justify-center text-slate-500 text-sm">
            Loading OpenStreetMap &amp; rental markers...
          </div>
        ) : (
          <MapContainer
            center={mapCenter}
            zoom={mapZoom}
            className="w-full h-full"
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FlyToCenter center={mapCenter} zoom={mapZoom} />

            {userPos && (
              <>
                <Marker position={userPos} icon={userLocationIcon}>
                  <Popup>Your selected / GPS location</Popup>
                </Marker>
                <Circle
                  center={userPos}
                  radius={radiusKm * 1000}
                  pathOptions={{ color: '#2563eb', fillColor: '#3b82f6', fillOpacity: 0.08 }}
                />
              </>
            )}

            {visibleMarkers.map((item) => (
              <Marker
                key={item.key}
                position={[item.lat, item.lng]}
                icon={item.kind === 'community' ? communityPinIcon : ownerPinIcon}
              >
                <Popup maxWidth={260}>
                  <div className="w-56">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-28 object-cover rounded-lg mb-2"
                      />
                    )}
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.kind === 'community'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {item.kind === 'community' ? (
                          <><Camera className="w-3 h-3" /> Community TO-LET</>
                        ) : (
                          <><Home className="w-3 h-3" /> {item.category}</>
                        )}
                      </span>
                      {item.isVerified && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700">
                          <BadgeCheck className="w-3 h-3" /> Verified
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-slate-900 text-sm leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-blue-700 font-extrabold text-sm mt-0.5">
                      {item.rent ? `${formatINR(item.rent)}/mo` : 'Rent on board'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                      {item.area || 'Approximate area'}
                    </p>
                    {item.distanceKm !== null && (
                      <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                        {formatDistance(item.distanceKm)}
                      </p>
                    )}

                    {item.kind === 'owner' || item.isPromoted ? (
                      <Link
                        to={`/property/${item.id}`}
                        className="mt-2.5 block w-full text-center py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                      >
                        View Details
                      </Link>
                    ) : (
                      <div className="mt-2 p-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-800 flex items-start gap-1">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>Community discovery. Exact address &amp; contact hidden until owner claims.</span>
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>

      <p className="text-xs text-slate-500 mt-3">
        Showing <strong>{visibleMarkers.length}</strong> mapped listings
        {userPos ? ` within ${radiusKm} KM of your selected point` : ''}.
      </p>
    </div>
  );
}
