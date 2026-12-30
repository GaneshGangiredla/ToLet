import { Link } from 'react-router-dom';
import { Radar, MapPin, Camera, Home } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center text-white">
                <Radar className="w-5 h-5" />
              </div>
              <span className="text-xl font-extrabold text-white">RentRadar</span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Find Your Next Home, Right Around the Corner. India&apos;s community-powered rental
              discovery platform combining verified owner listings with street-level TO-LET board
              discoveries.
            </p>
            <p className="text-xs text-slate-500 mt-4">
              Built with open-source tools: React, Tailwind CSS, Supabase, OpenStreetMap, Leaflet &amp; Tesseract.js.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Discover
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/explore" className="hover:text-white inline-flex items-center gap-1.5">
                  <Home className="w-3.5 h-3.5" /> Explore Properties
                </Link>
              </li>
              <li>
                <Link to="/map" className="hover:text-white inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Interactive Map
                </Link>
              </li>
              <li>
                <Link to="/capture-tolet" className="hover:text-white inline-flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" /> Capture TO-LET Board
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              For Owners &amp; Users
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/list-property" className="hover:text-white">
                  List Your Property
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-white">
                  User &amp; Owner Dashboard
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:text-white">
                  Login / Register
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} RentRadar India. Community-Powered Rental Discovery.</p>
          <p>Zero-cost open-source architecture • Map data &copy; OpenStreetMap contributors</p>
        </div>
      </div>
    </footer>
  );
}
