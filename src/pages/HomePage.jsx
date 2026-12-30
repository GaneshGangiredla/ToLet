import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Home,
  PlusCircle,
  Camera,
  MapPin,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Compass,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { POPULAR_CITIES } from '../lib/constants';
import PropertyCard from '../components/PropertyCard';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [recentProperties, setRecentProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [favouriteIds, setFavouriteIds] = useState(new Set());
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function loadRecent() {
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
        .limit(6);

      setRecentProperties(data || []);

      if (user) {
        const { data: favs } = await supabase
          .from('favourites')
          .select('property_id')
          .eq('user_id', user.id);
        setFavouriteIds(new Set((favs || []).map((f) => f.property_id)));
      }
      setLoading(false);
    }
    loadRecent();
  }, [user]);

  function handleSearch(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  }

  async function toggleFavourite(propertyId) {
    if (!user) {
      navigate('/auth', { state: { from: '/' } });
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

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative bg-gradient-to-br from-blue-50 via-white to-emerald-50 border-b border-slate-200 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Find Your Next Home, Right Around the Corner.
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Your Perfect Rental Home Is Closer Than You Think.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
              Discover rooms, houses, apartments and PG accommodations near you — powered by
              direct owner listings and community TO-LET board discoveries.
            </p>

            {/* Location Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 bg-white p-2 rounded-2xl shadow-md border border-slate-200 flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto"
            >
              <div className="relative flex-1">
                <MapPin className="w-5 h-5 text-blue-600 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter your location, area or PIN code."
                  className="w-full pl-11 pr-4 py-3 rounded-xl text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm sm:text-base transition-colors shrink-0"
              >
                <Search className="w-4 h-4" />
                Search
              </button>
            </form>
          </div>

          {/* 3 Prominent Action Cards */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
            <Link
              to="/explore"
              className="group bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                <Home className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center justify-between">
                Find a Rental
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Filter verified rooms, 1/2/3 BHK flats, PGs, and hostels by budget and area.
              </p>
            </Link>

            <Link
              to="/list-property"
              className="group bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                <PlusCircle className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center justify-between">
                List Your Property
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Property owners can upload photos, pin exact GPS location, and receive direct enquiries.
              </p>
            </Link>

            <Link
              to="/capture-tolet"
              className="group bg-gradient-to-br from-emerald-600 to-teal-600 text-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-white/20 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                <Camera className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold flex items-center justify-between">
                Capture a TO-LET Board
                <ArrowRight className="w-4 h-4 text-emerald-100 group-hover:translate-x-0.5 transition-transform" />
              </h2>
              <p className="text-sm text-emerald-50 mt-1">
                Snap a street TO-LET board! Auto-capture GPS &amp; extract details with built-in OCR.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* RECENTLY ADDED PROPERTIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Recently Added Rental Properties
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Freshly listed rooms, flats, and houses ready to move in.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/map"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700"
            >
              <Compass className="w-4 h-4 text-emerald-600" />
              Explore on Map
            </Link>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : recentProperties.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentProperties.map((prop) => (
              <PropertyCard
                key={prop.id}
                property={prop}
                isFavourited={favouriteIds.has(prop.id)}
                onToggleFavourite={toggleFavourite}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
            <Home className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">No properties listed yet</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              {isSupabaseConfigured
                ? 'Be the first to list a rental property or capture a street TO-LET board!'
                : 'Connect your Supabase database in .env to view and publish live rental listings.'}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to="/list-property"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                List a Property
              </Link>
              <Link
                to="/capture-tolet"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                Capture TO-LET Board
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* POPULAR LOCATIONS */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-2xl font-extrabold text-slate-900">Popular Locations in India</h2>
            <p className="text-sm text-slate-500 mt-1">
              Jump directly to active rental hubs and neighbourhoods.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {POPULAR_CITIES.map((city) => (
              <Link
                key={city.name}
                to={`/explore?q=${encodeURIComponent(city.name)}`}
                className="flex items-start gap-3.5 p-4 rounded-2xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{city.name}</h3>
                  <p className="text-xs text-slate-500">{city.state}</p>
                  <p className="text-xs text-slate-600 mt-1">{city.areas}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HOW RENTRADAR WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            How RentRadar Works
          </h2>
          <p className="text-sm sm:text-base text-slate-500 mt-2">
            Two powerful ways to discover rentals — zero brokerage, zero paid APIs, 100% community-driven.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center mb-4">
              1
            </div>
            <h3 className="text-lg font-bold text-slate-900">Owners List Directly</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              House owners and PG operators upload photos, INR rent, security deposit, facilities,
              and exact map coordinates in minutes.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center mb-4">
              2
            </div>
            <h3 className="text-lg font-bold text-slate-900">Community Snaps TO-LET Boards</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Spot a physical TO-LET board on the street? Capture it with your phone. RentRadar
              grabs GPS coordinates and uses Tesseract.js OCR to read rent, BHK, and phone details.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200">
            <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Verified &amp; Mapped Safely</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Community uploads stay in <strong>PENDING VERIFICATION</strong> until reviewed,
              protecting personal phone numbers. Verified listings appear on the interactive OpenStreetMap.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
