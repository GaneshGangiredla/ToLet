import { supabase } from './supabase';
import { getDistanceKm } from './formatters';

/**
 * Checks for potential duplicate listings or community TO-LET submissions
 * using matching phone numbers, nearby coordinates (< 50m), or similar titles.
 */
export async function checkDuplicateProperty({ mobile_number, latitude, longitude, title }) {
  if (!supabase) return { isDuplicate: false, reason: '' };

  try {
    if (mobile_number) {
      const { data: phoneMatches } = await supabase
        .from('properties')
        .select('id, title, latitude, longitude')
        .eq('mobile_number', mobile_number)
        .in('status', ['available', 'pending'])
        .limit(5);

      if (phoneMatches && phoneMatches.length > 0) {
        for (const match of phoneMatches) {
          const dist = getDistanceKm(latitude, longitude, match.latitude, match.longitude);
          if (dist !== null && dist < 0.05) {
            return {
              isDuplicate: true,
              reason: `A listing ("${match.title}") with the same phone number already exists within 50 meters.`,
            };
          }
          if (title && match.title.toLowerCase().trim() === title.toLowerCase().trim()) {
            return {
              isDuplicate: true,
              reason: `You already have an active listing titled "${match.title}" with this phone number.`,
            };
          }
        }
      }
    }

    if (latitude && longitude) {
      const delta = 0.0005; // ~55 meters
      const { data: nearby } = await supabase
        .from('properties')
        .select('id, title, latitude, longitude')
        .gte('latitude', latitude - delta)
        .lte('latitude', latitude + delta)
        .gte('longitude', longitude - delta)
        .lte('longitude', longitude + delta)
        .eq('status', 'available')
        .limit(3);

      if (nearby && nearby.length > 0 && title) {
        const titleLower = title.toLowerCase();
        const similar = nearby.find(
          (p) => p.title.toLowerCase().includes(titleLower) || titleLower.includes(p.title.toLowerCase())
        );
        if (similar) {
          return {
            isDuplicate: true,
            reason: `A very similar listing ("${similar.title}") already exists at this exact location.`,
          };
        }
      }
    }

    return { isDuplicate: false, reason: '' };
  } catch {
    return { isDuplicate: false, reason: '' };
  }
}

export async function checkDuplicateCommunityUpload({ detected_phone, latitude, longitude }) {
  if (!supabase) return { isDuplicate: false, reason: '' };

  try {
    if (latitude && longitude) {
      const delta = 0.0004; // ~45 meters
      const { data: nearby } = await supabase
        .from('community_uploads')
        .select('id, approximate_address, verification_status')
        .gte('latitude', latitude - delta)
        .lte('latitude', latitude + delta)
        .gte('longitude', longitude - delta)
        .lte('longitude', longitude + delta)
        .in('verification_status', ['PENDING VERIFICATION', 'APPROVED'])
        .limit(3);

      if (nearby && nearby.length > 0) {
        return {
          isDuplicate: true,
          reason: 'A TO-LET board has already been reported at this exact spot recently.',
        };
      }
    }

    if (detected_phone) {
      const { data: phoneMatch } = await supabase
        .from('community_uploads')
        .select('id')
        .eq('detected_phone', detected_phone)
        .in('verification_status', ['PENDING VERIFICATION', 'APPROVED'])
        .limit(1);

      if (phoneMatch && phoneMatch.length > 0) {
        return {
          isDuplicate: true,
          reason: 'A TO-LET board with this contact number has already been submitted.',
        };
      }
    }

    return { isDuplicate: false, reason: '' };
  } catch {
    return { isDuplicate: false, reason: '' };
  }
}
