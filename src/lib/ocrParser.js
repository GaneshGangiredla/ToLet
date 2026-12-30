import Tesseract from 'tesseract.js';
import { normalizeIndianMobile } from './formatters';

/**
 * Run Tesseract.js OCR on an image File or URL and return extracted text + parsed fields.
 * Never fabricates missing information — returns empty/null for undetected fields.
 */
export async function runToLetOCR(imageSource, onProgress) {
  const result = await Tesseract.recognize(imageSource, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof onProgress === 'function') {
        onProgress(Math.round((m.progress || 0) * 100));
      }
    },
  });

  const rawText = (result?.data?.text || '').trim();
  const parsed = parseToLetText(rawText);

  return {
    extracted_text: rawText,
    ...parsed,
  };
}

/**
 * Parse Indian TO-LET board text for phone numbers, rent, BHK, property type, availability, and contact name.
 */
export function parseToLetText(text) {
  if (!text) {
    return {
      detected_phone: '',
      detected_rent: '',
      detected_bhk: '',
      detected_property_type: '',
      detected_availability: '',
      contact_name: '',
    };
  }

  // 1. Detect Indian 10-digit mobile numbers (handles spaces, dashes, +91, 0 prefix)
  const phoneRegex = /(?:\+?91[\s\-]?)?(?:0)?([6-9]\d{2}[\s\-]?\d{3}[\s\-]?\d{4}|[6-9]\d{4}[\s\-]?\d{5}|[6-9]\d{9})/g;
  let detected_phone = '';
  const phoneMatches = text.match(phoneRegex);
  if (phoneMatches && phoneMatches.length > 0) {
    for (const candidate of phoneMatches) {
      const normalized = normalizeIndianMobile(candidate);
      if (normalized) {
        detected_phone = normalized;
        break;
      }
    }
  }

  // 2. Detect Rent Amount (e.g., "Rs. 12,000", "₹15000", "Rent 8500", "12k/month")
  let detected_rent = '';
  const rentPatterns = [
    /(?:rs\.?|inr|₹|rent)\s*[:\-]?\s*(\d{1,2}[,\s]?\d{3,4})/i,
    /(\d{1,2})\s*k\s*(?:\/|\s*per)?\s*(?:m|mo|month|pm)?/i,
    /(\d{4,5})\s*(?:\/\-|per\s*month|pm|\/m)/i,
  ];
  for (const pattern of rentPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const numStr = match[1].replace(/[,\s]/g, '');
      let val = parseInt(numStr, 10);
      if (pattern.source.includes('\\s*k') && val < 100) {
        val = val * 1000;
      }
      if (val >= 1000 && val <= 500000) {
        detected_rent = String(val);
        break;
      }
    }
  }

  // 3. Detect BHK / Room configuration
  let detected_bhk = '';
  const bhkMatch = text.match(/\b([1-4]\s*BHK|1\s*RK|SINGLE\s*ROOM|SHARED\s*ROOM)\b/i);
  if (bhkMatch) {
    detected_bhk = bhkMatch[1].toUpperCase().replace(/\s+/g, ' ');
  }

  // 4. Detect Property Type
  let detected_property_type = '';
  if (/\b(PG|PAYING\s*GUEST)\b/i.test(text)) {
    detected_property_type = 'PG';
  } else if (/\bHOSTEL\b/i.test(text)) {
    detected_property_type = 'Hostel';
  } else if (/\b(SHOP|OFFICE|COMMERCIAL|GODOWN|SHOWROOM)\b/i.test(text)) {
    detected_property_type = 'Commercial Property';
  } else if (/\b(INDEPENDENT\s*HOUSE|VILLA|DUPLEX)\b/i.test(text)) {
    detected_property_type = 'Independent House';
  } else if (/\b(FLAT|APARTMENT)\b/i.test(text)) {
    detected_property_type = 'Apartment';
  } else if (/\bSINGLE\s*ROOM\b/i.test(text)) {
    detected_property_type = 'Single Room';
  } else if (detected_bhk && /^[1-4]\s*BHK$/.test(detected_bhk)) {
    detected_property_type = detected_bhk;
  }

  // 5. Detect Availability / Tenant keywords
  const availabilityKeywords = [];
  if (/to[\s\-]?let/i.test(text)) availabilityKeywords.push('TO-LET');
  if (/available|vacant|vacancy/i.test(text)) availabilityKeywords.push('Available');
  if (/for\s*rent/i.test(text)) availabilityKeywords.push('For Rent');
  if (/family/i.test(text)) availabilityKeywords.push('Family');
  if (/bachelor/i.test(text)) availabilityKeywords.push('Bachelors');
  if (/boys/i.test(text)) availabilityKeywords.push('Boys');
  if (/girls|ladies/i.test(text)) availabilityKeywords.push('Girls');
  const detected_availability = availabilityKeywords.join(', ');

  // 6. Detect Contact Name if explicitly labelled
  let contact_name = '';
  const nameMatch = text.match(/(?:contact|owner|mr\.?|mrs\.?|shri)\s*[:\-]?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
  if (nameMatch && nameMatch[1]) {
    contact_name = nameMatch[1].trim();
  }

  return {
    detected_phone,
    detected_rent,
    detected_bhk,
    detected_property_type,
    detected_availability,
    contact_name,
  };
}
