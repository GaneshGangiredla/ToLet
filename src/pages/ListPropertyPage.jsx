import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  LocateFixed,
  Upload,
  Trash2,
  Star,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { supabase, STORAGE_BUCKET, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import {
  PROPERTY_CATEGORIES,
  PROPERTY_TYPES,
  FURNISHING_OPTIONS,
  PREFERRED_TENANTS,
  CONTACT_METHODS,
  FACILITIES_LIST,
} from '../lib/constants';
import {
  isValidIndianMobile,
  normalizeIndianMobile,
  isValidPinCode,
  validateImageFile,
} from '../lib/formatters';
import { getCurrentGPSPosition, reverseGeocode } from '../lib/geocoding';
import { checkDuplicateProperty } from '../lib/duplicateCheck';
import MapPicker from '../components/MapPicker';

const DEFAULT_FACILITIES = {
  water: true,
  electricity: true,
  parking: false,
  wifi: false,
  kitchen: false,
  balcony: false,
  lift: false,
  security: false,
  washing_machine: false,
};

export default function ListPropertyPage() {
  const { id: editId } = useParams();
  const isEditMode = Boolean(editId);
  const { user, profile, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '1 BHK',
    property_type: 'Residential',
    monthly_rent: '',
    security_deposit: '',
    maintenance_charges: '0',
    available_from: '',
    preferred_tenant: 'Any',
    bedrooms: '1',
    bathrooms: '1',
    furnishing_status: 'Semi-Furnished',
    floor_number: '1',
    total_floors: '3',
    facilities: DEFAULT_FACILITIES,
    state: '',
    city: '',
    area: '',
    complete_address: '',
    pin_code: '',
    latitude: '',
    longitude: '',
    owner_name: '',
    mobile_number: '',
    whatsapp_number: '',
    preferred_contact_method: 'Call & WhatsApp',
  });

  const [newImages, setNewImages] = useState([]); // { file, previewUrl, isPrimary }
  const [existingImages, setExistingImages] = useState([]);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (profile && !isEditMode) {
      setForm((prev) => ({
        ...prev,
        owner_name: prev.owner_name || profile.full_name || '',
        mobile_number: prev.mobile_number || profile.phone || '',
        whatsapp_number: prev.whatsapp_number || profile.phone || '',
      }));
    }
  }, [profile, isEditMode]);

  useEffect(() => {
    async function loadExisting() {
      if (!isEditMode || !supabase || !user) return;
      const { data, error: fetchErr } = await supabase
        .from('properties')
        .select('*, property_images(*)')
        .eq('id', editId)
        .single();

      if (fetchErr || !data) {
        setError('Listing not found.');
        return;
      }
      if (data.owner_id !== user.id && profile?.role !== 'admin') {
        setError('You do not have permission to edit this property.');
        return;
      }
      setForm({
        title: data.title || '',
        description: data.description || '',
        category: data.category || '1 BHK',
        property_type: data.property_type || 'Residential',
        monthly_rent: String(data.monthly_rent ?? ''),
        security_deposit: String(data.security_deposit ?? ''),
        maintenance_charges: String(data.maintenance_charges ?? '0'),
        available_from: data.available_from || '',
        preferred_tenant: data.preferred_tenant || 'Any',
        bedrooms: String(data.bedrooms ?? '1'),
        bathrooms: String(data.bathrooms ?? '1'),
        furnishing_status: data.furnishing_status || 'Semi-Furnished',
        floor_number: String(data.floor_number ?? '0'),
        total_floors: String(data.total_floors ?? '1'),
        facilities: { ...DEFAULT_FACILITIES, ...(data.facilities || {}) },
        state: data.state || '',
        city: data.city || '',
        area: data.area || '',
        complete_address: data.complete_address || '',
        pin_code: data.pin_code || '',
        latitude: data.latitude ?? '',
        longitude: data.longitude ?? '',
        owner_name: data.owner_name || '',
        mobile_number: data.mobile_number || '',
        whatsapp_number: data.whatsapp_number || '',
        preferred_contact_method: data.preferred_contact_method || 'Call & WhatsApp',
      });
      setExistingImages(data.property_images || []);
    }
    loadExisting();
  }, [editId, isEditMode, user, profile]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900">Sign in to List Your Property</h1>
        <p className="text-sm text-slate-600 mt-2">
          Create a free RentRadar account to publish your rental property and manage enquiries.
        </p>
        <Link
          to="/auth"
          state={{ from: '/list-property' }}
          className="inline-block mt-5 px-6 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700"
        >
          Login / Register
        </Link>
      </div>
    );
  }

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleFacility(key) {
    setForm((prev) => ({
      ...prev,
      facilities: { ...prev.facilities, [key]: !prev.facilities[key] },
    }));
  }

  async function handleDetectLocation() {
    setGpsLoading(true);
    setError('');
    try {
      const coords = await getCurrentGPSPosition();
      const geo = await reverseGeocode(coords.latitude, coords.longitude);
      setForm((prev) => ({
        ...prev,
        latitude: coords.latitude,
        longitude: coords.longitude,
        state: prev.state || geo.state,
        city: prev.city || geo.city,
        area: prev.area || geo.area,
        pin_code: prev.pin_code || geo.pin_code,
        complete_address: prev.complete_address || geo.complete_address,
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setGpsLoading(false);
    }
  }

  async function handleMapPinChange(lat, lng) {
    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
    const geo = await reverseGeocode(lat, lng);
    setForm((prev) => ({
      ...prev,
      state: prev.state || geo.state,
      city: prev.city || geo.city,
      area: prev.area || geo.area,
      pin_code: prev.pin_code || geo.pin_code,
    }));
  }

  function handleImageSelect(e) {
    const files = Array.from(e.target.files || []);
    const valid = [];
    for (const file of files) {
      const err = validateImageFile(file);
      if (err) {
        setError(err);
        continue;
      }
      valid.push({
        file,
        previewUrl: URL.createObjectURL(file),
        isPrimary: newImages.length === 0 && existingImages.length === 0 && valid.length === 0,
      });
    }
    setNewImages((prev) => [...prev, ...valid].slice(0, 8));
  }

  function removeNewImage(idx) {
    setNewImages((prev) => {
      const copy = prev.filter((_, i) => i !== idx);
      if (copy.length > 0 && !copy.some((img) => img.isPrimary) && !existingImages.some((i) => i.is_primary)) {
        copy[0].isPrimary = true;
      }
      return copy;
    });
  }

  function setPrimaryNewImage(idx) {
    setExistingImages((prev) => prev.map((img) => ({ ...img, is_primary: false })));
    setNewImages((prev) =>
      prev.map((img, i) => ({ ...img, isPrimary: i === idx }))
    );
  }

  async function removeExistingImage(imgId) {
    if (!supabase) return;
    await supabase.from('property_images').delete().eq('id', imgId);
    setExistingImages((prev) => prev.filter((img) => img.id !== imgId));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured. Add credentials to .env first.');
      return;
    }

    if (!form.title.trim()) return setError('Property title is required.');
    if (!form.monthly_rent || Number(form.monthly_rent) <= 0) {
      return setError('Please enter a valid monthly rent in INR.');
    }
    if (!isValidIndianMobile(form.mobile_number)) {
      return setError('Please enter a valid 10-digit Indian mobile number.');
    }
    if (form.pin_code && !isValidPinCode(form.pin_code)) {
      return setError('Please enter a valid 6-digit Indian PIN code.');
    }
    if (!form.city.trim() || !form.area.trim()) {
      return setError('City and Area are required.');
    }

    setSubmitting(true);
    try {
      const cleanMobile = normalizeIndianMobile(form.mobile_number);
      const cleanWhatsapp = form.whatsapp_number
        ? normalizeIndianMobile(form.whatsapp_number)
        : cleanMobile;

      if (!isEditMode) {
        const dup = await checkDuplicateProperty({
          mobile_number: cleanMobile,
          latitude: form.latitude ? Number(form.latitude) : null,
          longitude: form.longitude ? Number(form.longitude) : null,
          title: form.title,
        });
        if (dup.isDuplicate) {
          throw new Error(dup.reason);
        }
      }

      const payload = {
        owner_id: user.id,
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        property_type: form.property_type,
        monthly_rent: Number(form.monthly_rent),
        security_deposit: Number(form.security_deposit || 0),
        maintenance_charges: Number(form.maintenance_charges || 0),
        available_from: form.available_from || null,
        preferred_tenant: form.preferred_tenant,
        bedrooms: Number(form.bedrooms || 1),
        bathrooms: Number(form.bathrooms || 1),
        furnishing_status: form.furnishing_status,
        floor_number: Number(form.floor_number || 0),
        total_floors: Number(form.total_floors || 1),
        facilities: form.facilities,
        state: form.state.trim(),
        city: form.city.trim(),
        area: form.area.trim(),
        complete_address: form.complete_address.trim(),
        pin_code: form.pin_code.trim(),
        latitude: form.latitude !== '' ? Number(form.latitude) : null,
        longitude: form.longitude !== '' ? Number(form.longitude) : null,
        owner_name: form.owner_name.trim(),
        mobile_number: cleanMobile,
        whatsapp_number: cleanWhatsapp,
        preferred_contact_method: form.preferred_contact_method,
      };

      let propertyId = editId;

      if (isEditMode) {
        const { error: updErr } = await supabase
          .from('properties')
          .update(payload)
          .eq('id', editId);
        if (updErr) throw updErr;
      } else {
        const { data: inserted, error: insErr } = await supabase
          .from('properties')
          .insert(payload)
          .select('id')
          .single();
        if (insErr) throw insErr;
        propertyId = inserted.id;

        // Upgrade seeker profile to owner if needed
        if (profile?.role === 'seeker') {
          await supabase.from('profiles').update({ role: 'owner' }).eq('id', user.id);
        }
      }

      // Upload new images to Supabase Storage
      for (let i = 0; i < newImages.length; i++) {
        const img = newImages[i];
        const ext = img.file.name.split('.').pop() || 'jpg';
        const storagePath = `properties/${user.id}/${propertyId}/${Date.now()}-${i}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(storagePath, img.file, { upsert: false });

        if (!upErr) {
          const { data: urlData } = supabase.storage
            .from(STORAGE_BUCKET)
            .getPublicUrl(storagePath);

          await supabase.from('property_images').insert({
            property_id: propertyId,
            image_url: urlData.publicUrl,
            storage_path: storagePath,
            is_primary: img.isPrimary,
            sort_order: i,
          });
        }
      }

      setSuccessMsg(
        isEditMode
          ? 'Property updated successfully! Redirecting to dashboard...'
          : 'Property listed successfully! Redirecting to your Owner Dashboard...'
      );
      setTimeout(() => navigate('/dashboard'), 1200);
    } catch (err) {
      setError(err.message || 'Failed to save property.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1">
        {isEditMode ? 'Edit Rental Property' : 'List Your Rental Property'}
      </h1>
      <p className="text-sm text-slate-500 mb-6">
        Reach thousands of verified rental seekers directly — zero brokerage.
      </p>

      {error && (
        <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">1. Basic Information</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Property Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g., Spacious 2 BHK Flat near Metro Station"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Property Category *</label>
              <select
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {PROPERTY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Property Type *</label>
              <select
                value={form.property_type}
                onChange={(e) => updateField('property_type', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Describe room size, nearby landmarks, rules, ventilation, etc."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </section>

        {/* Rental Info */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">2. Rental Information (INR)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Rent (₹) *</label>
              <input
                type="number"
                required
                min={500}
                value={form.monthly_rent}
                onChange={(e) => updateField('monthly_rent', e.target.value)}
                placeholder="e.g., 14000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Security Deposit (₹)</label>
              <input
                type="number"
                min={0}
                value={form.security_deposit}
                onChange={(e) => updateField('security_deposit', e.target.value)}
                placeholder="e.g., 30000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Maintenance (₹/mo)</label>
              <input
                type="number"
                min={0}
                value={form.maintenance_charges}
                onChange={(e) => updateField('maintenance_charges', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Available From Date</label>
              <input
                type="date"
                value={form.available_from}
                onChange={(e) => updateField('available_from', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Tenant Type</label>
              <select
                value={form.preferred_tenant}
                onChange={(e) => updateField('preferred_tenant', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {PREFERRED_TENANTS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Property Details & Facilities */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">3. Property Details &amp; Facilities</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bedrooms</label>
              <input
                type="number"
                min={0}
                value={form.bedrooms}
                onChange={(e) => updateField('bedrooms', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bathrooms</label>
              <input
                type="number"
                min={0}
                value={form.bathrooms}
                onChange={(e) => updateField('bathrooms', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Furnishing</label>
              <select
                value={form.furnishing_status}
                onChange={(e) => updateField('furnishing_status', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {FURNISHING_OPTIONS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Floor No.</label>
              <input
                type="number"
                min={0}
                value={form.floor_number}
                onChange={(e) => updateField('floor_number', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Total Floors</label>
              <input
                type="number"
                min={1}
                value={form.total_floors}
                onChange={(e) => updateField('total_floors', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Available Facilities</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {FACILITIES_LIST.map((fac) => (
                <label
                  key={fac.key}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                    form.facilities[fac.key]
                      ? 'border-blue-500 bg-blue-50 text-blue-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(form.facilities[fac.key])}
                    onChange={() => toggleFacility(fac.key)}
                    className="rounded text-blue-600"
                  />
                  {fac.label}
                </label>
              ))}
            </div>
          </div>
        </section>

        {/* Location */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">4. Property Location</h2>
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={gpsLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <LocateFixed className="w-4 h-4" />
              {gpsLoading ? 'Detecting GPS...' : 'Detect My Location'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
              <input
                type="text"
                required
                value={form.state}
                onChange={(e) => updateField('state', e.target.value)}
                placeholder="e.g., Karnataka"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="e.g., Bengaluru"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Area / Locality *</label>
              <input
                type="text"
                required
                value={form.area}
                onChange={(e) => updateField('area', e.target.value)}
                placeholder="e.g., Indiranagar"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code</label>
              <input
                type="text"
                maxLength={6}
                value={form.pin_code}
                onChange={(e) => updateField('pin_code', e.target.value)}
                placeholder="e.g., 560038"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Complete Address</label>
            <input
              type="text"
              value={form.complete_address}
              onChange={(e) => updateField('complete_address', e.target.value)}
              placeholder="House/Flat No., Street, Landmark"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">
              Click anywhere on the map below to pin the exact property location:
              {form.latitude && form.longitude && (
                <span className="ml-2 text-blue-700 font-semibold">
                  ({form.latitude}, {form.longitude})
                </span>
              )}
            </p>
            <MapPicker
              latitude={form.latitude}
              longitude={form.longitude}
              onChange={handleMapPinChange}
              variant="owner"
            />
          </div>
        </section>

        {/* Images */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">5. Property Photographs</h2>
          <p className="text-xs text-slate-500">
            Upload up to 8 images (JPG, PNG, WebP, max 5 MB each). Star one photo as Primary.
          </p>

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-2xl p-6 cursor-pointer hover:border-blue-400 hover:bg-blue-50/40 transition-colors">
            <Upload className="w-7 h-7 text-blue-600 mb-2" />
            <span className="text-sm font-semibold text-slate-700">Click to select property photos</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleImageSelect}
              className="hidden"
            />
          </label>

          {(existingImages.length > 0 || newImages.length > 0) && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {existingImages.map((img) => (
                <div key={img.id} className="relative rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100">
                  <img src={img.image_url} alt="Property" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(img.id)}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-red-600 text-white"
                    title="Delete photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  {img.is_primary && (
                    <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                      Primary
                    </span>
                  )}
                </div>
              ))}

              {newImages.map((img, idx) => (
                <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100">
                  <img src={img.previewUrl} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPrimaryNewImage(idx)}
                    className={`absolute top-1.5 left-1.5 p-1 rounded-full ${
                      img.isPrimary ? 'bg-amber-500 text-white' : 'bg-white/90 text-slate-600'
                    }`}
                    title="Set as primary photo"
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeNewImage(idx)}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-red-600 text-white"
                    title="Remove photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Contact Info */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">6. Contact Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Name *</label>
              <input
                type="text"
                required
                value={form.owner_name}
                onChange={(e) => updateField('owner_name', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Contact Method</label>
              <select
                value={form.preferred_contact_method}
                onChange={(e) => updateField('preferred_contact_method', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {CONTACT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number (10-digit India) *</label>
              <input
                type="tel"
                required
                value={form.mobile_number}
                onChange={(e) => updateField('mobile_number', e.target.value)}
                placeholder="9876543210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Number</label>
              <input
                type="tel"
                value={form.whatsapp_number}
                onChange={(e) => updateField('whatsapp_number', e.target.value)}
                placeholder="Same as mobile if blank"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-base shadow-sm transition-colors"
        >
          {submitting
            ? 'Saving Property...'
            : isEditMode
            ? 'Update Property Listing'
            : 'Submit Property'}
        </button>
      </form>
    </div>
  );
}
