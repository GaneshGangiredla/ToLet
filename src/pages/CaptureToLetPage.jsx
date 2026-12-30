import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  Upload,
  LocateFixed,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { supabase, STORAGE_BUCKET, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { PROPERTY_CATEGORIES } from '../lib/constants';
import { validateImageFile, isValidIndianMobile, normalizeIndianMobile } from '../lib/formatters';
import { getCurrentGPSPosition, reverseGeocode } from '../lib/geocoding';
import { runToLetOCR } from '../lib/ocrParser';
import { checkDuplicateCommunityUpload } from '../lib/duplicateCheck';
import MapPicker from '../components/MapPicker';

export default function CaptureToLetPage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState(null);

  const [form, setForm] = useState({
    extracted_text: '',
    detected_phone: '',
    detected_rent: '',
    detected_bhk: '',
    detected_property_type: 'Single Room',
    detected_availability: '',
    contact_name: '',
    notes: '',
    latitude: '',
    longitude: '',
    approximate_address: '',
    city: '',
    area: '',
    pin_code: '',
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4">
          <Camera className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">Sign in to Capture TO-LET Boards</h1>
        <p className="text-sm text-slate-600 mt-2">
          Help people in your neighbourhood find hidden street rentals! Sign in for free to submit a TO-LET board photo.
        </p>
        <Link
          to="/auth"
          state={{ from: '/capture-tolet' }}
          className="inline-block mt-5 px-6 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700"
        >
          Login / Register
        </Link>
      </div>
    );
  }

  async function detectGPS() {
    setGpsStatus('Requesting GPS permission...');
    try {
      const coords = await getCurrentGPSPosition();
      const geo = await reverseGeocode(coords.latitude, coords.longitude);
      setForm((prev) => ({
        ...prev,
        latitude: coords.latitude,
        longitude: coords.longitude,
        approximate_address: geo.approximate_address,
        city: geo.city,
        area: geo.area,
        pin_code: geo.pin_code,
      }));
      setGpsStatus(`GPS captured (${coords.latitude}, ${coords.longitude})`);
    } catch (err) {
      setGpsStatus(err.message);
    }
  }

  async function handleImagePicked(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const valErr = validateImageFile(file);
    if (valErr) {
      setError(valErr);
      return;
    }

    setError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));

    // Step 3 & 4: Automatically request GPS permission
    detectGPS();

    // Step 5 & 6: Run Tesseract.js OCR
    setOcrRunning(true);
    setOcrProgress(5);
    try {
      const ocr = await runToLetOCR(file, (pct) => setOcrProgress(pct));
      setForm((prev) => ({
        ...prev,
        extracted_text: ocr.extracted_text,
        detected_phone: ocr.detected_phone || prev.detected_phone,
        detected_rent: ocr.detected_rent || prev.detected_rent,
        detected_bhk: ocr.detected_bhk || prev.detected_bhk,
        detected_property_type: ocr.detected_property_type || prev.detected_property_type,
        detected_availability: ocr.detected_availability || prev.detected_availability,
        contact_name: ocr.contact_name || prev.contact_name,
      }));
    } catch {
      setError('OCR could not read the text clearly. You can still enter details manually.');
    } finally {
      setOcrRunning(false);
    }
  }

  async function handleMapSelect(lat, lng) {
    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
    const geo = await reverseGeocode(lat, lng);
    setForm((prev) => ({
      ...prev,
      approximate_address: geo.approximate_address,
      city: geo.city,
      area: geo.area,
      pin_code: geo.pin_code,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured. Add credentials to .env first.');
      return;
    }
    if (!imageFile) {
      setError('Please capture or upload a TO-LET board photograph first.');
      return;
    }
    if (!form.latitude || !form.longitude) {
      setError('Please allow GPS or pin the board location on the map.');
      return;
    }
    if (form.detected_phone && !isValidIndianMobile(form.detected_phone)) {
      setError('Detected phone number does not look like a valid 10-digit Indian mobile number. Please correct or clear it.');
      return;
    }

    setSubmitting(true);
    try {
      const cleanPhone = form.detected_phone ? normalizeIndianMobile(form.detected_phone) : '';

      const dup = await checkDuplicateCommunityUpload({
        detected_phone: cleanPhone,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
      });
      if (dup.isDuplicate) {
        throw new Error(dup.reason);
      }

      const ext = imageFile.name.split('.').pop() || 'jpg';
      const storagePath = `community/${user.id}/${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, imageFile, { upsert: false });
      if (upErr) throw upErr;

      const { data: urlData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(storagePath);

      const { data: inserted, error: insErr } = await supabase
        .from('community_uploads')
        .insert({
          contributor_id: user.id,
          image_url: urlData.publicUrl,
          storage_path: storagePath,
          extracted_text: form.extracted_text,
          detected_phone: cleanPhone,
          detected_rent: form.detected_rent ? Number(form.detected_rent) : null,
          detected_bhk: form.detected_bhk.trim(),
          detected_property_type: form.detected_property_type,
          detected_availability: form.detected_availability.trim(),
          contact_name: form.contact_name.trim(),
          notes: form.notes.trim(),
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
          approximate_address: form.approximate_address.trim(),
          city: form.city.trim(),
          area: form.area.trim(),
          pin_code: form.pin_code.trim(),
          verification_status: 'PENDING VERIFICATION',
        })
        .select('id')
        .single();

      if (insErr) throw insErr;
      setSubmittedId(inserted.id);
    } catch (err) {
      setError(err.message || 'Failed to save TO-LET discovery.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center">
        <div className="bg-white rounded-2xl border border-emerald-200 p-8 shadow-sm">
          <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto mb-3" />
          <h1 className="text-2xl font-extrabold text-slate-900">
            TO-LET Board Submitted!
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            Status: <span className="font-bold text-amber-700">PENDING VERIFICATION</span>.
            Thank you for helping the RentRadar community! Unverified phone numbers are kept
            private until an admin reviews or the property owner claims the listing.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              View My Contributions
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmittedId(null);
                setImageFile(null);
                setPreviewUrl('');
              }}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Capture Another Board
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-2">
          <Sparkles className="w-3.5 h-3.5" /> Smart OCR + GPS Discovery
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Capture TO-LET Board
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Photograph any street TO-LET sign. RentRadar captures GPS coordinates and extracts rent,
          BHK, and phone details using free on-device Tesseract.js OCR.
        </p>
      </div>

      {error && (
        <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1 & 2: Capture or Upload Photo */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-3">
            Step 1: Take Photo or Upload TO-LET Board Image
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <label className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm cursor-pointer transition-colors">
              <Camera className="w-5 h-5" />
              Use Mobile Camera
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                onChange={handleImagePicked}
                className="hidden"
              />
            </label>

            <label className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm cursor-pointer transition-colors">
              <Upload className="w-5 h-5" />
              Upload Existing Photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImagePicked}
                className="hidden"
              />
            </label>
          </div>

          {previewUrl && (
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 max-h-80 flex items-center justify-center">
              <img
                src={previewUrl}
                alt="TO-LET Board Preview"
                className="max-h-80 object-contain"
              />
            </div>
          )}

          {ocrRunning && (
            <div className="mt-4 p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-3 text-sm text-blue-800">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <div className="flex-1">
                <p className="font-semibold">Reading board text with Tesseract.js OCR... {ocrProgress}%</p>
                <div className="w-full h-1.5 bg-blue-200 rounded-full mt-1.5 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all"
                    style={{ width: `${ocrProgress}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Step 2: Review & Edit Extracted Details */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Step 2: Verify &amp; Correct Detected Information
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Raw OCR Extracted Text
            </label>
            <textarea
              rows={3}
              value={form.extracted_text}
              onChange={(e) => setForm((p) => ({ ...p, extracted_text: e.target.value }))}
              placeholder="Extracted text from the board will appear here..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-slate-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Detected Mobile Number
              </label>
              <input
                type="tel"
                value={form.detected_phone}
                onChange={(e) => setForm((p) => ({ ...p, detected_phone: e.target.value }))}
                placeholder="10-digit mobile (optional if unreadable)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Detected Monthly Rent (₹)
              </label>
              <input
                type="number"
                value={form.detected_rent}
                onChange={(e) => setForm((p) => ({ ...p, detected_rent: e.target.value }))}
                placeholder="e.g., 12000 (leave blank if not on board)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Detected BHK / Configuration
              </label>
              <input
                type="text"
                value={form.detected_bhk}
                onChange={(e) => setForm((p) => ({ ...p, detected_bhk: e.target.value }))}
                placeholder="e.g., 1 BHK, 2 BHK, Single Room"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Property Type
              </label>
              <select
                value={form.detected_property_type}
                onChange={(e) => setForm((p) => ({ ...p, detected_property_type: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {PROPERTY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Availability / Keywords
              </label>
              <input
                type="text"
                value={form.detected_availability}
                onChange={(e) => setForm((p) => ({ ...p, detected_availability: e.target.value }))}
                placeholder="e.g., TO-LET, Family, Bachelors"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Name (if visible)
              </label>
              <input
                type="text"
                value={form.contact_name}
                onChange={(e) => setForm((p) => ({ ...p, contact_name: e.target.value }))}
                placeholder="Optional"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Step 3: GPS & Map Pin */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              Step 3: Location &amp; OpenStreetMap Pin *
            </h2>
            <button
              type="button"
              onClick={detectGPS}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <LocateFixed className="w-4 h-4" />
              Capture GPS Now
            </button>
          </div>

          {gpsStatus && <p className="text-xs font-medium text-blue-700">{gpsStatus}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={form.area}
              onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
              placeholder="Area / Street"
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              placeholder="City"
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              value={form.pin_code}
              onChange={(e) => setForm((p) => ({ ...p, pin_code: e.target.value }))}
              placeholder="PIN Code"
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <input
            type="text"
            value={form.approximate_address}
            onChange={(e) => setForm((p) => ({ ...p, approximate_address: e.target.value }))}
            placeholder="Approximate readable address"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />

          <MapPicker
            latitude={form.latitude}
            longitude={form.longitude}
            onChange={handleMapSelect}
            variant="community"
          />
        </section>

        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            <strong>Privacy &amp; Verification Policy:</strong> All community TO-LET uploads start
            with status <strong>PENDING VERIFICATION</strong>. Phone numbers are never published
            publicly until verified by an admin or claimed by the property owner.
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-base shadow-sm transition-colors"
        >
          {submitting ? 'Saving TO-LET Discovery...' : 'Submit TO-LET Discovery'}
        </button>
      </form>
    </div>
  );
}
