import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  BadgeCheck,
  Heart,
  Flag,
  Phone,
  MessageCircle,
  BedDouble,
  Bath,
  Sofa,
  Calendar,
  Building2,
  Check,
  Send,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { FACILITIES_LIST } from '../lib/constants';
import { formatINR } from '../lib/formatters';
import MapPicker from '../components/MapPicker';
import PropertyCard from '../components/PropertyCard';

export default function PropertyDetailsPage() {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [activeImg, setActiveImg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isFav, setIsFav] = useState(false);

  const [enquiryMsg, setEnquiryMsg] = useState('');
  const [enquiryPhone, setEnquiryPhone] = useState('');
  const [enquirySent, setEnquirySent] = useState(false);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Fake / Misleading Listing');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile?.phone) {
      setEnquiryPhone(profile.phone);
    }
  }, [profile]);

  useEffect(() => {
    async function loadProperty() {
      if (!isSupabaseConfigured || !supabase || !id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const { data, error: fetchErr } = await supabase
        .from('properties')
        .select('*, property_images(id, image_url, is_primary, sort_order)')
        .eq('id', id)
        .single();

      if (fetchErr || !data) {
        setProperty(null);
        setLoading(false);
        return;
      }

      setProperty(data);
      setActiveImg(0);

      // Save to local recently viewed
      try {
        const key = 'rentradar_recently_viewed';
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        const updated = [id, ...existing.filter((x) => x !== id)].slice(0, 12);
        localStorage.setItem(key, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }

      // Increment view count safely
      supabase.rpc('increment_property_views', { prop_id: id }).then(() => {});

      // Fetch similar properties in same city or category
      const { data: simData } = await supabase
        .from('properties')
        .select('*, property_images(id, image_url, is_primary)')
        .eq('status', 'available')
        .neq('id', id)
        .eq('city', data.city)
        .limit(3);
      setSimilar(simData || []);

      if (user) {
        const { data: fav } = await supabase
          .from('favourites')
          .select('id')
          .eq('user_id', user.id)
          .eq('property_id', id)
          .maybeSingle();
        setIsFav(Boolean(fav));
      }
      setLoading(false);
    }
    loadProperty();
  }, [id, user]);

  async function toggleFavourite() {
    if (!user) {
      navigate('/auth', { state: { from: `/property/${id}` } });
      return;
    }
    if (!supabase) return;
    if (isFav) {
      await supabase.from('favourites').delete().eq('user_id', user.id).eq('property_id', id);
      setIsFav(false);
    } else {
      await supabase.from('favourites').insert({ user_id: user.id, property_id: id });
      setIsFav(true);
    }
  }

  async function handleEnquiry(e) {
    e.preventDefault();
    setError('');
    if (!user) {
      navigate('/auth', { state: { from: `/property/${id}` } });
      return;
    }
    if (!enquiryPhone.trim() || !enquiryMsg.trim()) {
      setError('Please enter your phone number and message.');
      return;
    }
    const { error: insErr } = await supabase.from('enquiries').insert({
      property_id: property.id,
      seeker_id: user.id,
      owner_id: property.owner_id,
      seeker_name: profile?.full_name || user.email || 'RentRadar User',
      seeker_phone: enquiryPhone.trim(),
      seeker_email: user.email || '',
      message: enquiryMsg.trim(),
    });
    if (insErr) {
      setError(insErr.message);
    } else {
      setEnquirySent(true);
      setEnquiryMsg('');
    }
  }

  async function handleReport(e) {
    e.preventDefault();
    if (!user) {
      navigate('/auth', { state: { from: `/property/${id}` } });
      return;
    }
    await supabase.from('reports').insert({
      reporter_id: user.id,
      property_id: property.id,
      reason: reportReason,
      details: reportDetails.trim(),
    });
    setReportSent(true);
    setShowReport(false);
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-96 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Property Not Found</h1>
        <p className="text-sm text-slate-500 mt-2">
          This listing may have been removed or is no longer available.
        </p>
        <Link
          to="/explore"
          className="inline-block mt-5 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
        >
          Browse Other Properties
        </Link>
      </div>
    );
  }

  const images = (property.property_images || []).sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary)
  );
  const currentImg = images[activeImg]?.image_url;
  const whatsappNum = property.whatsapp_number || property.mobile_number;
  const whatsappHref = whatsappNum
    ? `https://wa.me/91${whatsappNum}?text=${encodeURIComponent(
        `Hi, I saw your property "${property.title}" on RentRadar (${formatINR(property.monthly_rent)}/mo). Is it still available?`
      )}`
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Gallery + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Image Gallery */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="aspect-[16/10] bg-slate-100 flex items-center justify-center">
              {currentImg ? (
                <img
                  src={currentImg}
                  alt={property.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-slate-400 text-sm">No photos provided</span>
              )}
            </div>
            {images.length > 1 && (
              <div className="p-3 flex gap-2 overflow-x-auto border-t border-slate-100">
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImg(i)}
                    className={`w-20 h-14 rounded-lg overflow-hidden border-2 shrink-0 ${
                      i === activeImg ? 'border-blue-600' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Main Info */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                    {property.category}
                  </span>
                  {property.is_verified && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold">
                      <BadgeCheck className="w-3.5 h-3.5" /> Verified Listing
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold capitalize ${
                      property.status === 'available'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {property.status}
                  </span>
                </div>
                <h1 className="text-2xl font-extrabold text-slate-900">{property.title}</h1>
                <p className="text-sm text-slate-500 flex items-center gap-1.5 mt-1">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  {[property.complete_address, property.area, property.city, property.state, property.pin_code]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleFavourite}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold ${
                    isFav
                      ? 'bg-red-50 border-red-200 text-red-600'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  {isFav ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowReport((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <Flag className="w-4 h-4" />
                  Report
                </button>
              </div>
            </div>

            {reportSent && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                Thank you. Your report has been submitted to RentRadar moderators.
              </div>
            )}

            {showReport && (
              <form onSubmit={handleReport} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Report Suspicious Listing</h3>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  <option>Fake / Misleading Listing</option>
                  <option>Already Rented Out</option>
                  <option>Incorrect Rent or Photos</option>
                  <option>Broker Pretending as Owner</option>
                  <option>Spam / Scam</option>
                </select>
                <textarea
                  rows={2}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Optional details..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
                >
                  Submit Report
                </button>
              </form>
            )}

            {/* Key Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <BedDouble className="w-3.5 h-3.5" /> Bedrooms
                </p>
                <p className="font-bold text-slate-900 mt-0.5">{property.bedrooms}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <Bath className="w-3.5 h-3.5" /> Bathrooms
                </p>
                <p className="font-bold text-slate-900 mt-0.5">{property.bathrooms}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <Sofa className="w-3.5 h-3.5" /> Furnishing
                </p>
                <p className="font-bold text-slate-900 mt-0.5">{property.furnishing_status}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" /> Floor
                </p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {property.floor_number} of {property.total_floors}
                </p>
              </div>
            </div>

            {property.description && (
              <div className="pt-4 border-t border-slate-100">
                <h2 className="text-base font-bold text-slate-900 mb-2">About This Property</h2>
                <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                  {property.description}
                </p>
              </div>
            )}

            {/* Facilities */}
            <div className="pt-4 border-t border-slate-100">
              <h2 className="text-base font-bold text-slate-900 mb-3">Facilities &amp; Amenities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {FACILITIES_LIST.map((fac) => {
                  const has = Boolean(property.facilities?.[fac.key]);
                  return (
                    <div
                      key={fac.key}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium ${
                        has
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-50 text-slate-400 border border-slate-100 line-through'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      {fac.label}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Map */}
            {property.latitude && property.longitude && (
              <div className="pt-4 border-t border-slate-100">
                <h2 className="text-base font-bold text-slate-900 mb-3">Location on Map</h2>
                <MapPicker
                  latitude={property.latitude}
                  longitude={property.longitude}
                  onChange={() => {}}
                  height="260px"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Rent + Owner Contact */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm sticky top-20 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Monthly Rent
              </p>
              <p className="text-3xl font-extrabold text-blue-700 mt-1">
                {formatINR(property.monthly_rent)}
                <span className="text-sm font-medium text-slate-500">/mo</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs border-y border-slate-100 py-3">
              <div>
                <span className="text-slate-500 block">Security Deposit</span>
                <span className="font-bold text-slate-900">
                  {formatINR(property.security_deposit)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Maintenance</span>
                <span className="font-bold text-slate-900">
                  {property.maintenance_charges ? formatINR(property.maintenance_charges) : 'Included'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Preferred Tenant</span>
                <span className="font-bold text-slate-900">{property.preferred_tenant}</span>
              </div>
              <div>
                <span className="text-slate-500 block flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Available From
                </span>
                <span className="font-bold text-slate-900">
                  {property.available_from || 'Immediate'}
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500">Listed By</p>
              <p className="text-base font-bold text-slate-900">{property.owner_name}</p>
              <p className="text-xs text-slate-500">
                Preferred: {property.preferred_contact_method}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {property.mobile_number && (
                <a
                  href={`tel:+91${property.mobile_number}`}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  <Phone className="w-4 h-4" />
                  Call Owner
                </a>
              )}
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </a>
              )}
            </div>

            {/* In-app Enquiry Form */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 mb-2">Send In-App Enquiry</h3>
              {error && (
                <p className="text-xs text-red-600 mb-2 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {error}
                </p>
              )}
              {enquirySent ? (
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Enquiry sent to the owner!
                </div>
              ) : (
                <form onSubmit={handleEnquiry} className="space-y-2.5">
                  <input
                    type="tel"
                    required
                    value={enquiryPhone}
                    onChange={(e) => setEnquiryPhone(e.target.value)}
                    placeholder="Your 10-digit mobile number"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <textarea
                    rows={3}
                    required
                    value={enquiryMsg}
                    onChange={(e) => setEnquiryMsg(e.target.value)}
                    placeholder="Hi, I am interested in this rental. When can I visit?"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" /> Send Enquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Similar Properties */}
      {similar.length > 0 && (
        <section className="mt-14">
          <h2 className="text-xl font-extrabold text-slate-900 mb-5">
            Similar Properties in {property.city}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {similar.map((prop) => (
              <PropertyCard key={prop.id} property={prop} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
