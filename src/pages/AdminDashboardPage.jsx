import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Home,
  Camera,
  Flag,
  CheckCircle2,
  XCircle,
  Trash2,
  BadgeCheck,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../lib/formatters';

export default function AdminDashboardPage() {
  const { isAdmin, loading: authLoading } = useAuth();
  const [tab, setTab] = useState('community');
  const [users, setUsers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [communityUploads, setCommunityUploads] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAdminData() {
      if (!isSupabaseConfigured || !supabase || !isAdmin) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const [uRes, pRes, cRes, rRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('properties').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('community_uploads').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('reports').select('*, properties(title)').order('created_at', { ascending: false }).limit(100),
      ]);
      setUsers(uRes.data || []);
      setProperties(pRes.data || []);
      setCommunityUploads(cRes.data || []);
      setReports(rRes.data || []);
      setLoading(false);
    }
    if (!authLoading) {
      loadAdminData();
    }
  }, [isAdmin, authLoading]);

  if (authLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-sm text-slate-500">
        Loading Admin Dashboard...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <ShieldCheck className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h1 className="text-2xl font-extrabold text-slate-900">Admin Access Required</h1>
        <p className="text-sm text-slate-600 mt-2">
          Only authorized RentRadar administrators can access moderation and verification controls.
        </p>
      </div>
    );
  }

  async function updateCommunityStatus(id, status) {
    await supabase
      .from('community_uploads')
      .update({ verification_status: status })
      .eq('id', id);
    setCommunityUploads((prev) =>
      prev.map((c) => (c.id === id ? { ...c, verification_status: status } : c))
    );
  }

  async function verifyProperty(id, is_verified) {
    await supabase.from('properties').update({ is_verified }).eq('id', id);
    setProperties((prev) => prev.map((p) => (p.id === id ? { ...p, is_verified } : p)));
  }

  async function updatePropertyStatus(id, status) {
    await supabase.from('properties').update({ status }).eq('id', id);
    setProperties((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
  }

  async function verifyOwner(userId, is_verified_owner) {
    await supabase.from('profiles').update({ is_verified_owner }).eq('id', userId);
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, is_verified_owner } : u))
    );
  }

  async function updateReportStatus(id, status) {
    await supabase.from('reports').update({ status }).eq('id', id);
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  }

  const pendingUploads = communityUploads.filter(
    (c) => c.verification_status === 'PENDING VERIFICATION'
  ).length;
  const openReports = reports.filter((r) => r.status === 'open').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6 flex items-center gap-2">
        <ShieldCheck className="w-7 h-7 text-emerald-600" />
        RentRadar Admin Dashboard
      </h1>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Registered Users</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{users.length}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Total Listings</p>
          <p className="text-2xl font-extrabold text-blue-700 mt-1">{properties.length}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Pending TO-LET Reviews</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{pendingUploads}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Open Reports</p>
          <p className="text-2xl font-extrabold text-red-600 mt-1">{openReports}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 border-b border-slate-200">
        {[
          { id: 'community', label: 'Community TO-LET Queue', icon: Camera },
          { id: 'properties', label: 'All Listings', icon: Home },
          { id: 'reports', label: 'Reported Listings', icon: Flag },
          { id: 'users', label: 'Users & Owners', icon: Users },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${
                tab === t.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* COMMUNITY UPLOADS */}
      {tab === 'community' && (
        <div className="space-y-4">
          {communityUploads.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-4 justify-between">
              <div className="flex gap-4">
                <img src={c.image_url} alt="TO-LET" className="w-28 h-28 rounded-xl object-cover bg-slate-100 shrink-0" />
                <div className="text-xs space-y-1">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-slate-800">
                    {c.verification_status}
                  </span>
                  <p className="text-sm font-bold text-slate-900">
                    {c.detected_bhk || c.detected_property_type} •{' '}
                    {c.detected_rent ? `${formatINR(c.detected_rent)}/mo` : 'Rent not detected'}
                  </p>
                  <p className="text-slate-600">{c.approximate_address}</p>
                  {c.detected_phone && (
                    <p className="text-slate-700 font-medium">Detected Phone: {c.detected_phone}</p>
                  )}
                  <p className="text-slate-400 line-clamp-2">{c.extracted_text}</p>
                </div>
              </div>
              <div className="flex sm:flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => updateCommunityStatus(c.id, 'APPROVED')}
                  className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => updateCommunityStatus(c.id, 'REJECTED')}
                  className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ALL LISTINGS */}
      {tab === 'properties' && (
        <div className="space-y-3">
          {properties.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div>
                <p className="text-sm font-bold text-slate-900">{p.title}</p>
                <p className="text-slate-500">
                  {p.category} • {formatINR(p.monthly_rent)}/mo • {p.area}, {p.city} • Status: <strong>{p.status}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => verifyProperty(p.id, !p.is_verified)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold ${
                    p.is_verified ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <BadgeCheck className="w-3.5 h-3.5" />
                  {p.is_verified ? 'Verified' : 'Verify'}
                </button>
                <button
                  type="button"
                  onClick={() => updatePropertyStatus(p.id, 'expired')}
                  className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-semibold"
                >
                  Mark Expired
                </button>
                <button
                  type="button"
                  onClick={() => updatePropertyStatus(p.id, 'removed')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* REPORTS */}
      {tab === 'reports' && (
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div>
                <p className="text-sm font-bold text-slate-900">{r.properties?.title || 'Listing Report'}</p>
                <p className="text-red-700 font-semibold">{r.reason}</p>
                <p className="text-slate-600">{r.details}</p>
                <p className="text-slate-400">Status: {r.status}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => updateReportStatus(r.id, 'resolved')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                >
                  Resolve
                </button>
                <button
                  type="button"
                  onClick={() => updateReportStatus(r.id, 'dismissed')}
                  className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-800 font-semibold"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div className="space-y-3">
          {users.map((u) => (
            <div key={u.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div>
                <p className="text-sm font-bold text-slate-900">{u.full_name || 'Unnamed User'}</p>
                <p className="text-slate-500">
                  {u.email} • {u.phone || 'No phone'} • Role: <strong className="uppercase">{u.role}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => verifyOwner(u.id, !u.is_verified_owner)}
                className={`px-3 py-1.5 rounded-lg font-semibold ${
                  u.is_verified_owner
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {u.is_verified_owner ? 'Verified Owner' : 'Verify Owner'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
