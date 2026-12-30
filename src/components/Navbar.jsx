import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Radar,
  Home,
  Search,
  MapPin,
  Camera,
  PlusCircle,
  User,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { isAuthenticated, profile, isAdmin, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-50 text-blue-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  async function handleSignOut() {
    setProfileMenuOpen(false);
    setMobileOpen(false);
    await signOut();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center text-white shadow-sm">
              <Radar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-slate-900">
                Rent<span className="text-blue-600">Radar</span>
              </span>
              <span className="hidden sm:block text-[10px] font-medium text-emerald-600 -mt-1">
                Community TO-LET Discovery
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <NavLink to="/" className={navLinkClass} end>
              <Home className="w-4 h-4" />
              Home
            </NavLink>
            <NavLink to="/explore" className={navLinkClass}>
              <Search className="w-4 h-4" />
              Explore Properties
            </NavLink>
            <NavLink to="/map" className={navLinkClass}>
              <MapPin className="w-4 h-4" />
              Map View
            </NavLink>
            <NavLink
              to="/capture-tolet"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`
              }
            >
              <Camera className="w-4 h-4" />
              Capture TO-LET
            </NavLink>
            <NavLink to="/list-property" className={navLinkClass}>
              <PlusCircle className="w-4 h-4" />
              List Your Property
            </NavLink>
          </nav>

          {/* Auth / Profile Menu */}
          <div className="hidden lg:flex items-center gap-2">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 hover:border-slate-300 bg-white text-sm font-medium text-slate-700 transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
                    {(profile?.full_name || 'U').slice(0, 1).toUpperCase()}
                  </div>
                  <span className="max-w-[120px] truncate">
                    {profile?.full_name || 'My Account'}
                  </span>
                </button>

                {profileMenuOpen && (
                  <div
                    onMouseLeave={() => setProfileMenuOpen(false)}
                    className="absolute right-0 mt-2 w-56 rounded-xl bg-white shadow-lg border border-slate-200 py-1.5 z-50"
                  >
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {profile?.full_name || 'RentRadar User'}
                      </p>
                      <p className="text-xs text-slate-500 capitalize">
                        {profile?.role || 'seeker'} account
                      </p>
                    </div>
                    <Link
                      to="/dashboard"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <LayoutDashboard className="w-4 h-4 text-blue-600" />
                      User Dashboard
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        Admin Panel
                      </Link>
                    )}
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/auth"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <User className="w-4 h-4" />
                Login / Register
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <NavLink to="/" onClick={() => setMobileOpen(false)} className={navLinkClass} end>
            <Home className="w-4 h-4" /> Home
          </NavLink>
          <NavLink to="/explore" onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <Search className="w-4 h-4" /> Explore Properties
          </NavLink>
          <NavLink to="/map" onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <MapPin className="w-4 h-4" /> Map View
          </NavLink>
          <NavLink
            to="/capture-tolet"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold bg-emerald-50 text-emerald-700"
          >
            <Camera className="w-4 h-4" /> Capture TO-LET
          </NavLink>
          <NavLink to="/list-property" onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <PlusCircle className="w-4 h-4" /> List Your Property
          </NavLink>

          <div className="pt-2 mt-2 border-t border-slate-100 space-y-1">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <LayoutDashboard className="w-4 h-4 text-blue-600" />
                  Dashboard ({profile?.full_name || 'Account'})
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Admin Dashboard
                  </Link>
                )}
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 text-left"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
              >
                <User className="w-4 h-4" /> Login / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
