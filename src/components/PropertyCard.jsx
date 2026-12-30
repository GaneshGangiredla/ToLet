import { Link } from 'react-router-dom';
import {
  MapPin,
  BadgeCheck,
  Heart,
  BedDouble,
  Bath,
  Sofa,
  Camera,
} from 'lucide-react';
import { formatINR, formatRelativeDate, formatDistance } from '../lib/formatters';

export default function PropertyCard({
  property,
  isFavourited = false,
  onToggleFavourite,
  distanceKm = null,
}) {
  const images = property.property_images || [];
  const primaryImg =
    images.find((img) => img.is_primary)?.image_url ||
    images[0]?.image_url ||
    null;

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col">
      {/* Image */}
      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
        <Link to={`/property/${property.id}`} className="block w-full h-full">
          {primaryImg ? (
            <img
              src={primaryImg}
              alt={property.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
              <Camera className="w-8 h-8 mb-1" />
              <span className="text-xs">No photo uploaded</span>
            </div>
          )}
        </Link>

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-slate-800 shadow-sm">
            {property.category}
          </span>
          {property.is_verified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-600 text-white shadow-sm">
              <BadgeCheck className="w-3.5 h-3.5" /> Verified
            </span>
          )}
          {property.status === 'rented' && (
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500 text-white shadow-sm">
              Rented
            </span>
          )}
        </div>

        {/* Favourite button */}
        {onToggleFavourite && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleFavourite(property.id);
            }}
            aria-label={isFavourited ? 'Remove from favourites' : 'Save to favourites'}
            className={`absolute top-3 right-3 p-2 rounded-full shadow-sm transition-colors ${
              isFavourited
                ? 'bg-red-500 text-white'
                : 'bg-white/90 text-slate-600 hover:text-red-500'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavourited ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-baseline justify-between gap-2 mb-1">
          <p className="text-lg font-extrabold text-blue-700">
            {formatINR(property.monthly_rent)}
            <span className="text-xs font-medium text-slate-500">/month</span>
          </p>
          <span className="text-xs text-slate-400">
            {formatRelativeDate(property.created_at)}
          </span>
        </div>

        <Link
          to={`/property/${property.id}`}
          className="text-base font-bold text-slate-900 hover:text-blue-600 line-clamp-1 mb-1"
        >
          {property.title}
        </Link>

        <p className="text-xs text-slate-500 flex items-center gap-1 mb-3 line-clamp-1">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {[property.area, property.city, property.pin_code].filter(Boolean).join(', ')}
        </p>

        {distanceKm !== null && (
          <p className="text-xs font-medium text-emerald-700 mb-2">
            {formatDistance(distanceKm)}
          </p>
        )}

        {/* Quick specs */}
        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <BedDouble className="w-3.5 h-3.5 text-slate-400" />
            {property.bedrooms} Bed
          </span>
          <span className="inline-flex items-center gap-1">
            <Bath className="w-3.5 h-3.5 text-slate-400" />
            {property.bathrooms} Bath
          </span>
          <span className="inline-flex items-center gap-1">
            <Sofa className="w-3.5 h-3.5 text-slate-400" />
            {property.furnishing_status?.replace(' Furnished', '')}
          </span>
        </div>
      </div>
    </div>
  );
}
