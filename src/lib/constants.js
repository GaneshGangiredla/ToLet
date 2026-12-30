export const PROPERTY_CATEGORIES = [
  'Single Room',
  '1 BHK',
  '2 BHK',
  '3 BHK',
  '4 BHK',
  'Independent House',
  'Apartment',
  'PG',
  'Hostel',
  'Shared Room',
  'Commercial Property',
];

export const PROPERTY_TYPES = ['Residential', 'PG / Hostel', 'Commercial'];

export const FURNISHING_OPTIONS = [
  'Unfurnished',
  'Semi-Furnished',
  'Fully Furnished',
];

export const PREFERRED_TENANTS = [
  'Any',
  'Family',
  'Bachelors',
  'Students',
  'Working Professionals',
  'Girls Only',
  'Boys Only',
];

export const CONTACT_METHODS = [
  'Call & WhatsApp',
  'Call Only',
  'WhatsApp Only',
  'In-App Enquiry',
];

export const FACILITIES_LIST = [
  { key: 'water', label: '24x7 Water' },
  { key: 'electricity', label: 'Electricity Backup' },
  { key: 'parking', label: 'Parking' },
  { key: 'wifi', label: 'Wi-Fi' },
  { key: 'kitchen', label: 'Kitchen' },
  { key: 'balcony', label: 'Balcony' },
  { key: 'lift', label: 'Lift / Elevator' },
  { key: 'security', label: '24x7 Security' },
  { key: 'washing_machine', label: 'Washing Machine' },
];

export const POPULAR_CITIES = [
  { name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946, areas: 'Koramangala, Indiranagar, HSR, Whitefield' },
  { name: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867, areas: 'Madhapur, Gachibowli, Kondapur, Kukatpally' },
  { name: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567, areas: 'Hinjewadi, Kothrud, Viman Nagar, Wakad' },
  { name: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777, areas: 'Andheri, Powai, Bandra, Thane' },
  { name: 'Delhi NCR', state: 'Delhi', lat: 28.6139, lng: 77.209, areas: 'Saket, Noida Sec 62, Gurugram, Dwarka' },
  { name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707, areas: 'Velachery, Anna Nagar, Adyar, OMR' },
];

export const DEFAULT_MAP_CENTER = [12.9716, 77.5946]; // Bengaluru

export const RADIUS_OPTIONS_KM = [1, 3, 5, 10, 20];

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (Supabase free-tier friendly)
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
