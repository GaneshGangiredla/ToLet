import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  X,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  PROPERTY_CATEGORIES,
  FURNISHING_OPTIONS,
  PREFERRED_TENANTS,
} from '../lib/constants';
import { getDistanceKm } from '../lib/formatters';
import { getCurrentGPSPosition } from '../lib/geocoding';
import PropertyCard from '../components/PropertyCard';
import { useAuth } from '../context/AuthContext';

const INITIAL_FILTERS = {
  q: '',
  minRent: '',
  maxRent: '',
  category: '',
  bhk: '',
  furnishing: '',
  preferredTenant: '',
  availableFrom: '',
  parking: false,
  water: false,
  verifiedOnly: false,
  sort: 'recent',
};

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    ...INITIAL_FILTERS,
    q: searchParams.get('q') || '',
  });
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [userCoords, setUserCoords] = useState(null);
  const [favouriteIds, setFavouriteIds] = useState(new Set());
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    if (qParam !== filters.q) {
      setFilters((prev) => ({ ...prev, q: qParam }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    async function loadData() {
      if (!isSupabaseConfigured || !supabase) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const { data } = await supabase
        .from('properties')
        .select('*, property_images(id, image_url, is_primary)')
        .eq('status', 'available')
        .order('created_at', { ascending: false })
        .limit(200);

      setProperties(data || []);

      if (user) {
        const { data: favs } = await supabase
          .from('favourites')
          .select('property_id')
          .eq('user_id', user.id);
        setFavouriteIds(new Set((favs || []).map((f) => f.property_id)));
      }
      setLoading(false);
    }
    loadData();
  }, [user]);

  async function handleSortChange(newSort) {
    setFilters((prev) => ({ ...prev, sort: newSort }));
    if (newSort === 'nearest' && !userCoords) {
      try {
        const coords = await getCurrentGPSPosition();
        setUserCoords(coords);
      } catch {
        // Ignore if denied; distance falls back gracefully
      }
    }
  }

  function clearFilters() {
    setFilters(INITIAL_FILTERS);
    setSearchParams({});
  }

  async function toggleFavourite(propertyId) {
    if (!user) {
      navigate('/auth', { state: { from: '/explore' } });
      return;
    }
    if (!supabase) return;
    if (favouriteIds.has(propertyId)) {
      await supabase
        .from('favourites')
        .delete()
        .eq('user_id', user.id)
        .eq('property_id', propertyId);
      setFavouriteIds((prev) => {
        const next = new Set(prev);
        next.delete(propertyId);
        return next;
      });
    } else {
      await supabase
        .from('favourites')
        .insert({ user_id: user.id, property_id: propertyId });
      setFavouriteIds((prev) => new Set(prev).add(propertyId));
    }
  }

  const filteredProperties = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const list = properties
      .map((p) => {
        const distanceKm = userCoords
          ? getDistanceKm(userCoords.latitude, userCoords.longitude, p.latitude, p.longitude)
          : null;
        return { ...p, _distanceKm: distanceKm };
      })
      .filter((p) => {
        if (q) {
          const haystack = [p.title, p.city, p.area, p.pin_code, p.state]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        if (filters.minRent && p.monthly_rent < Number(filters.minRent)) return false;
        if (filters.maxRent && p.monthly_rent > Number(filters.maxRent)) return false;
        if (filters.category && p.category !== filters.category) return false;
        if (filters.bhk && Number(p.bedrooms) !== Number(filters.bhk)) return false;
        if (filters.furnishing && p.furnishing_status !== filters.furnishing) return false;
        if (
          filters.preferredTenant &&
          p.preferred_tenant !== filters.preferredTenant &&
          p.preferred_tenant !== 'Any'
        ) {
          return false;
        }
        if (filters.availableFrom && p.available_from && p.available_from > filters.availableFrom) {
          return false;
        }
        if (filters.parking && !p.facilities?.parking) return false;
        if (filters.water && !p.facilities?.water) return false;
        if (filters.verifiedOnly && !p.is_verified) return false;
        return true;
      });

    if (filters.sort === 'rent_asc') {
      list.sort((a, b) => a.monthly_rent - b.monthly_rent);
    } else if (filters.sort === 'rent_desc') {
      list.sort((a, b) => b.monthly_rent - a.monthly_rent);
    } else if (filters.sort === 'nearest') {
      list.sort((a, b) => (a._distanceKm ?? 99999) - (b._distanceKm ?? 99999));
    } else {
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return list;
  }, [properties, filters, userCoords]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Explore Rental Properties
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Search by city, area, PIN code, budget, and facilities across India.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          className="md:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700"
        >
          <SlidersHorizontal className="w-4 h-4" />
          {showFilters ? 'Hide Filters' : 'Show Filters'}
        </button>
      </div>

      {/* Top Search & Sort Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={filters.q}
            onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
            placeholder="Search city, area, PIN code or property title..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {filters.q && (
            <button
              type="button"
              onClick={() => setFilters((p) => ({ ...p, q: '' }))}
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={filters.sort}
          onChange={(e) => handleSortChange(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="recent">Sort: Recently Added</option>
          <option value="rent_asc">Sort: Lowest Rent</option>
          <option value="rent_desc">Sort: Highest Rent</option>
          <option value="nearest">Sort: Nearest Location (GPS)</option>
        </select>

        <button
          type="button"
          onClick={clearFilters}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700"
        >
          <RotateCcw className="w-4 h-4" />
          Clear Filters
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Filters */}
        <aside className={`${showFilters ? 'block' : 'hidden'} lg:block lg:col-span-1`}>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 sticky top-20">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                Filters
              </h2>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Reset
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Min Rent (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={filters.minRent}
                  onChange={(e) => setFilters((p) => ({ ...p, minRent: e.target.value }))}
                  placeholder="e.g. 5000"
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Max Rent (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={filters.maxRent}
                  onChange={(e) => setFilters((p) => ({ ...p, maxRent: e.target.value }))}
                  placeholder="e.g. 25000"
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Property Category</label>
              <select
                value={filters.category}
                onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white"
              >
                <option value="">All Categories</option>
                {PROPERTY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Bedrooms (BHK)</label>
              <select
                value={filters.bhk}
                onChange={(e) => setFilters((p) => ({ ...p, bhk: e.target.value }))}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white"
              >
                <option value="">Any</option>
                <option value="1">1 Bedroom / RK</option>
                <option value="2">2 Bedrooms</option>
                <option value="3">3 Bedrooms</option>
                <option value="4">4+ Bedrooms</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Furnishing</label>
              <select
                value={filters.furnishing}
                onChange={(e) => setFilters((p) => ({ ...p, furnishing: e.target.value }))}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white"
              >
                <option value="">Any</option>
                {FURNISHING_OPTIONS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Preferred Tenant</label>
              <select
                value={filters.preferredTenant}
                onChange={(e) => setFilters((p) => ({ ...p, preferredTenant: e.target.value }))}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white"
              >
                <option value="">Any</option>
                {PREFERRED_TENANTS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Available By Date</label>
              <input
                type="date"
                value={filters.availableFrom}
                onChange={(e) => setFilters((p) => ({ ...p, availableFrom: e.target.value }))}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.parking}
                  onChange={(e) => setFilters((p) => ({ ...p, parking: e.target.checked }))}
                  className="rounded border-slate-300 text-blue-600"
                />
                Parking Available
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.water}
                  onChange={(e) => setFilters((p) => ({ ...p, water: e.target.checked }))}
                  className="rounded border-slate-300 text-blue-600"
                />
                24x7 Water Facility
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.verifiedOnly}
                  onChange={(e) => setFilters((p) => ({ ...p, verifiedOnly: e.target.checked }))}
                  className="rounded border-slate-300 text-emerald-600"
                />
                Verified Listings Only
              </label>
            </div>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between mb-4 text-sm text-slate-600">
            <span>
              Showing <strong>{filteredProperties.length}</strong> properties
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-80 rounded-2xl bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : filteredProperties.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredProperties.map((prop) => (
                <PropertyCard
                  key={prop.id}
                  property={prop}
                  distanceKm={prop._distanceKm}
                  isFavourited={favouriteIds.has(prop.id)}
                  onToggleFavourite={toggleFavourite}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <MapPin className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900">No matching rentals found</h3>
              <p className="text-sm text-slate-500 mt-1">
                Try clearing some filters or searching a broader city or PIN code.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
