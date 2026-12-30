# RentRadar — Community-Powered Rental Discovery Platform

**Tagline:** *Find Your Next Home, Right Around the Corner.*

RentRadar is a full-stack, mobile-first Progressive Web App (PWA) built for Indian renters, property owners, and community contributors. It combines **direct owner listings** with **community-powered street TO-LET board discovery** using GPS and on-device Tesseract.js OCR — built 100% on **free-tier** and **open-source** technologies.

---

## Tech Stack (Zero Cost)

- **Frontend:** React.js, Vite, JavaScript, Tailwind CSS, Lucide React
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage, Row Level Security)
- **Maps & Geocoding:** OpenStreetMap, Leaflet.js, React Leaflet, Browser Geolocation API, Nominatim
- **OCR:** Tesseract.js (runs locally in the browser — zero paid OCR APIs)
- **Hosting:** Vercel Free Tier

---

## Key Features

1. **Direct Property Owner Listings:** Multi-step form with INR rent/deposit, Indian mobile & PIN code validation, GPS + map pin picker, multi-image upload, duplicate detection, and Owner Dashboard.
2. **Smart TO-LET Board Capture:** Capture a street TO-LET board with mobile camera or file upload -> auto-capture GPS coordinates -> extract text with Tesseract.js OCR -> auto-detect 10-digit Indian phone numbers, rent, BHK, property type -> save with `PENDING VERIFICATION` status. Unverified phone numbers are never exposed publicly.
3. **Interactive Map Discovery:** OpenStreetMap + Leaflet map with distinct markers for Owner Listings (blue) and Approved Community TO-LET Discoveries (green), GPS "Near Me", and 1–20 KM radius filtering.
4. **Advanced Search & Filters:** Filter by city, area, PIN code, min/max rent, category, BHK, furnishing, preferred tenant, availability date, parking, water, and verified status.
5. **User, Owner & Admin Dashboards:** Favourites, Enquiries, Recently Viewed, Owner Listing Management, Community Upload Moderation, Report Handling, and Owner Claim Verification.
6. **Progressive Web App (PWA):** Installable on Android/iOS with manifest and offline app-shell caching.

---

## Free-Tier Limitations to Note

- **Supabase Free Tier:** 500 MB database, 1 GB file storage, 50,000 monthly active users. Images are capped at 5 MB each (`JPG`, `PNG`, `WebP`) to conserve storage.
- **OpenStreetMap Nominatim:** Free public geocoding is rate-limited (~1 request/second). Avoid bulk automated geocoding.
- **Tesseract.js:** Runs in the user's browser; accuracy depends on photo lighting and clarity. Contributors can always edit/correct extracted fields manually.

---

## Local Setup Instructions

### 1. Clone & Install

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Supabase project credentials:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Security:** Never put your Supabase `service_role` key in `.env` or frontend code. Only use the `anon` public key.

### 3. Set Up Supabase Database & Storage

1. Open your Supabase project -> **SQL Editor**.
2. Paste and run the entire contents of `supabase/schema.sql`.
   - This creates all 8 tables (`profiles`, `properties`, `property_images`, `community_uploads`, `favourites`, `enquiries`, `reports`, `property_verifications`), indexes, triggers, `public_community_discoveries` view, RLS policies, and the `property-media` storage bucket.
3. To promote a user to **Admin**, run in Supabase SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin-email@example.com';
   ```

### 4. Run Locally

```bash
npm run dev
```

### 5. Build & Deploy on Vercel (Free Tier)

```bash
npm run build
```

1. Push the repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project Settings -> Environment Variables.
4. Deploy!
