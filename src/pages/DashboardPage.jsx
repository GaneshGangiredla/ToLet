import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Heart,
  MessageSquare,
  Camera,
  Clock,
  Building2,
  PlusCircle,
  Edit3,
  Trash2,
  CheckCircle2,
  Eye,
  ShieldCheck,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatINR, formatRelativeDate } from '../lib/formatters';
import PropertyCard from '../components/PropertyCard';

export default function DashboardPage() {
  const { user, profile, isAuthenticated, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('properties');

  const [myProperties, setMyProperties] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [sentEnquiries, setSentEnquiries] = useState([]);
  const [receivedEnquiries, setReceivedEnquiries] = useState([]);
  const [myUploads, setMyUploads] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [approvedDiscoveries, setApprovedDiscoveries] = useState([]);

  const [profileForm, setProfileForm] = useState({ full_name: '', phone: '', city: '', role: 'seeker' });
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        full_name: profile.full_name || '',
        phone: profile.phone || '',
        city: profile.city || '',
        role: profile.role || 'seeker',
      });
      if (profile.role === 'seeker') {
        setActiveTab('favourites');
      }
    }
  }, [profile]);

  useEffect(() => {
    async function loadDashboard() {
      if (!isSupabaseConfigured || !supabase || !user) return;

      const [propsRes, favRes, sentRes, recRes, upRes, discRes] = await Promise.all([
        supabase
          .from('properties')
          .select('*, property_images(image_url, is_primary)')
          .eq('owner_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('favourites')
          .select('property_id, properties(*, property_images(image_url, is_primary))')
          .eq('user_id', user.id),
        supabase
          .from('enquiries')
          .select('*, properties(title, city)')
          .eq('seeker_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('enquiries')
          .select('*, properties(title)')
          .eq('owner_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('community_uploads')
          .select('*')
          .eq('contributor_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('public_community_discoveries')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      setMyProperties(propsRes.data || []);
      setFavourites((favRes.data || []).map((f) => f.properties).filter(Boolean));
      setSentEnquiries(sentRes.data || []);
      setReceivedEnquiries(recRes.data || []);
      setMyUploads(upRes.data || []);
      setApprovedDiscoveries(discRes.data || []);

      // Load recently viewed from localStorage
      try {
        const ids = JSON.parse(localStorage.getItem('rentradar_recently_viewed') || '[]');
        if (ids.length > 0) {
          const { data: rv } = await supabase
            .from('properties')
            .select('*, property_images(image_url, is_primary)')
            .in('id', ids);
          setRecentlyViewed(rv || []);
        }
      } catch {
        // Ignore
      }
    }
    loadDashboard();
  }, [user]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900">Sign in to view your Dashboard</h1>
        <Link
          to="/auth"
          className="inline-block mt-5 px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
        >
          Login / Register
        </Link>
      </div>
    );
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!supabase) return;
    await supabase
      .from('profiles')
      .update({
        full_name: profileForm.full_name.trim(),
        phone: profileForm.phone.trim(),
        city: profileForm.city.trim(),
      })
      .eq('id', user.id);
    await refreshProfile();
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  }

  async function togglePropertyStatus(prop) {
    const nextStatus = prop.status === 'available' ? 'rented' : 'available';
    await supabase.from('properties').update({ status: nextStatus }).eq('id', prop.id);
    setMyProperties((prev) =>
      prev.map((p) => (p.id === prop.id ? { ...p, status: nextStatus } : p))
    );
  }

  async function deleteProperty(propId) {
    if (!window.confirm('Delete this property listing permanently?')) return;
    await supabase.from('properties').delete().eq('id', propId);
    setMyProperties((prev) => prev.filter((p) => p.id !== propId));
  }

  async function claimCommunityBoard(uploadId) {
    const { error } = await supabase.from('property_verifications').insert({
      community_upload_id: uploadId,
      requested_by: user.id,
      verification_type: 'owner_claim',
      notes: 'Owner requested to claim and verify this street TO-LET board.',
    });
    if (!error) {
      alert('Claim request submitted! An admin will verify your ownership shortly.');
    }
  }

  const totalViews = myProperties.reduce((sum, p) => sum + (p.views_count || 0), 0);
  const activeCount = myProperties.filter((p) => p.status === 'available').length;
  const rentedCount = myProperties.filter((p) => p.status === 'rented').length;

  const tabs = [
    { id: 'properties', label: 'Owner Listings', icon: Building2 },
    { id: 'favourites', label: 'Favourites', icon: Heart },
    { id: 'enquiries', label: 'Enquiries', icon: MessageSquare },
    { id: 'uploads', label: 'TO-LET Uploads', icon: Camera },
    { id: 'recent', label: 'Recently Viewed', icon: Clock },
    { id: 'profile', label: 'Profile & Settings', icon: User },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Welcome, {profile?.full_name || 'RentRadar User'}
          </h1>
          <p className="text-sm text-slate-500 capitalize">
            {profile?.role || 'seeker'} Account • {user?.email}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/capture-tolet"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            <Camera className="w-4 h-4" /> Capture TO-LET
          </Link>
          <Link
            to="/list-property"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            <PlusCircle className="w-4 h-4" /> Add Property
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 border-b border-slate-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB: OWNER PROPERTIES */}
      {activeTab === 'properties' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">Active Listings</p>
              <p className="text-2xl font-extrabold text-blue-700 mt-1">{activeCount}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">Rented Properties</p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1">{rentedCount}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">Total Property Views</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{totalViews}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">Enquiries Received</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1">{receivedEnquiries.length}</p>
            </div>
          </div>

          {myProperties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
              <p className="text-sm text-slate-600">You haven&apos;t listed any properties yet.</p>
              <Link
                to="/list-property"
                className="inline-block mt-3 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
              >
                List Your First Property
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {myProperties.map((prop) => (
                <div
                  key={prop.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/property/${prop.id}`}
                        className="font-bold text-slate-900 hover:text-blue-600"
                      >
                        {prop.title}
                      </Link>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                          prop.status === 'available'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {prop.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {prop.category} • {formatINR(prop.monthly_rent)}/mo • {prop.area}, {prop.city} •{' '}
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3 h-3" /> {prop.views_count || 0} views
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePropertyStatus(prop)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                    >
                      {prop.status === 'available' ? 'Mark as Rented' : 'Mark as Available'}
                    </button>
                    <Link
                      to={`/edit-property/${prop.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => deleteProperty(prop.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Claim Community TO-LET Boards */}
          {approvedDiscoveries.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                Claim &amp; Verify a Community TO-LET Discovery
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {approvedDiscoveries.slice(0, 4).map((d) => (
                  <div key={d.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                    <div className="text-xs">
                      <p className="font-bold text-slate-900">
                        {d.detected_bhk || d.detected_property_type} — {d.area || d.city}
                      </p>
                      <p className="text-slate-500">{d.approximate_address}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => claimCommunityBoard(d.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold shrink-0"
                    >
                      Claim Property
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: FAVOURITES */}
      {activeTab === 'favourites' && (
        favourites.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            No saved favourites yet. Browse <Link to="/explore" className="text-blue-600 font-semibold">Explore Properties</Link> to save listings.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {favourites.map((p) => (
              <PropertyCard key={p.id} property={p} isFavourited={true} />
            ))}
          </div>
        )
      )}

      {/* TAB: ENQUIRIES */}
      {activeTab === 'enquiries' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="font-bold text-slate-900 mb-3">Enquiries Received (Owner)</h2>
            {receivedEnquiries.length === 0 ? (
              <p className="text-xs text-slate-500">No enquiries received yet.</p>
            ) : (
              <div className="space-y-3">
                {receivedEnquiries.map((enq) => (
                  <div key={enq.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                    <p className="font-bold text-slate-900">{enq.properties?.title}</p>
                    <p className="text-slate-600">
                      From: <strong>{enq.seeker_name}</strong> ({enq.seeker_phone})
                    </p>
                    <p className="text-slate-700">{enq.message}</p>
                    <p className="text-slate-400">{formatRelativeDate(enq.created_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="font-bold text-slate-900 mb-3">My Sent Enquiries</h2>
            {sentEnquiries.length === 0 ? (
              <p className="text-xs text-slate-500">You haven&apos;t sent any enquiries yet.</p>
            ) : (
              <div className="space-y-3">
                {sentEnquiries.map((enq) => (
                  <div key={enq.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                    <p className="font-bold text-slate-900">{enq.properties?.title}</p>
                    <p className="text-slate-700">{enq.message}</p>
                    <p className="text-slate-400">{formatRelativeDate(enq.created_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: COMMUNITY UPLOADS */}
      {activeTab === 'uploads' && (
        myUploads.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            You haven&apos;t captured any street TO-LET boards yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myUploads.map((u) => (
              <div key={u.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex gap-4">
                <img
                  src={u.image_url}
                  alt="TO-LET"
                  className="w-24 h-24 rounded-xl object-cover shrink-0 bg-slate-100"
                />
                <div className="text-xs space-y-1">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full font-bold ${
                      u.verification_status === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : u.verification_status === 'REJECTED'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {u.verification_status}
                  </span>
                  <p className="font-bold text-slate-900 text-sm">
                    {u.detected_bhk || u.detected_property_type || 'TO-LET Discovery'}
                  </p>
                  <p className="text-slate-600">{u.approximate_address || 'Pinned location'}</p>
                  {u.detected_rent && (
                    <p className="font-semibold text-blue-700">{formatINR(u.detected_rent)}/mo</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* TAB: RECENTLY VIEWED */}
      {activeTab === 'recent' && (
        recentlyViewed.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            No recently viewed properties yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentlyViewed.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        )
      )}

      {/* TAB: PROFILE */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="max-w-lg bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Profile &amp; Account Settings</h2>
          {profileSaved && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Profile updated!
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              value={profileForm.full_name}
              onChange={(e) => setProfileForm((p) => ({ ...p, full_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
            <input
              type="tel"
              value={profileForm.phone}
              onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
            <input
              type="text"
              value={profileForm.city}
              onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            Save Profile
          </button>
        </form>
      )}
    </div>
  );
}
