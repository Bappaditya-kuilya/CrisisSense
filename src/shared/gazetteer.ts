import type { GeoPoint } from './types';

export interface GazetteerEntry extends GeoPoint {
  aliases: string[];
}

/**
 * Grounded gazetteer of flood & cyclone-prone locations across West Bengal,
 * Odisha, Assam, Bihar, and coastal/riverine Indian corridors.
 * Locations are ONLY geocoded when explicit textual evidence exists in the message.
 */
export const DISASTER_GAZETTEER: GazetteerEntry[] = [
  {
    canonicalName: 'Canning, South 24 Parganas',
    district: 'South 24 Parganas',
    state: 'West Bengal',
    lat: 22.3106,
    lng: 88.6579,
    aliases: ['canning', 'कैंनिंग', 'ক্যানিং', 'canning bazar', 'canning station', 'canning ghat'],
  },
  {
    canonicalName: 'Kakdwip, South 24 Parganas',
    district: 'South 24 Parganas',
    state: 'West Bengal',
    lat: 21.876,
    lng: 88.1853,
    aliases: ['kakdwip', 'kakdip', 'काकद्वीप', 'কাকদ্বীপ', 'lot 8', 'lot no 8'],
  },
  {
    canonicalName: 'Sagar Island, Sundarbans',
    district: 'South 24 Parganas',
    state: 'West Bengal',
    lat: 21.7269,
    lng: 88.1095,
    aliases: ['sagar island', 'gangasagar', 'ganga sagar', 'সাগর দ্বীপ', 'गंगासागर', 'sagar dwip'],
  },
  {
    canonicalName: 'Gosaba, Sundarbans',
    district: 'South 24 Parganas',
    state: 'West Bengal',
    lat: 22.1652,
    lng: 88.8077,
    aliases: ['gosaba', 'গোসাবা', 'गोसाबा', 'gosaba jetty', 'gosaba bazar'],
  },
  {
    canonicalName: 'Diamond Harbour, South 24 Parganas',
    district: 'South 24 Parganas',
    state: 'West Bengal',
    lat: 22.1927,
    lng: 88.1895,
    aliases: ['diamond harbour', 'diamond harbor', 'ডায়মন্ড হারবার', 'डायमंड हार्बर'],
  },
  {
    canonicalName: 'Digha, Purba Medinipur',
    district: 'Purba Medinipur',
    state: 'West Bengal',
    lat: 21.6266,
    lng: 87.5074,
    aliases: ['digha', 'new digha', 'old digha', 'দীঘা', 'दीघा', 'shankarpur'],
  },
  {
    canonicalName: 'Haldia, Purba Medinipur',
    district: 'Purba Medinipur',
    state: 'West Bengal',
    lat: 22.0667,
    lng: 88.0698,
    aliases: ['haldia', 'হলদিয়া', 'हल्दिया', 'haldia port', 'haldia township'],
  },
  {
    canonicalName: 'Howrah Station / Shibpur',
    district: 'Howrah',
    state: 'West Bengal',
    lat: 22.5839,
    lng: 88.3426,
    aliases: ['howrah', 'haora', 'shibpur', 'हावड़ा', 'হাওড়া', 'howrah bridge', 'santragachi'],
  },
  {
    canonicalName: 'Salt Lake Sector V, Kolkata',
    district: 'North 24 Parganas',
    state: 'West Bengal',
    lat: 22.5726,
    lng: 88.4339,
    aliases: ['salt lake', 'bidhannagar', 'sector v', 'sector 5', 'সল্টলেক', 'सॉल्ट लेक'],
  },
  {
    canonicalName: 'Park Circus / Ballygunge, Kolkata',
    district: 'Kolkata',
    state: 'West Bengal',
    lat: 22.5411,
    lng: 88.3665,
    aliases: ['park circus', 'ballygunge', 'kolkata', 'calcutta', 'কলকাতা', 'कोलकाता', 'behala', 'jadavpur'],
  },
  {
    canonicalName: 'Basirhat, North 24 Parganas',
    district: 'North 24 Parganas',
    state: 'West Bengal',
    lat: 22.6574,
    lng: 88.8672,
    aliases: ['basirhat', 'hasnabad', 'বসিরহাট', 'बशीरहाट', 'hingalganj'],
  },
  {
    canonicalName: 'Puri, Odisha',
    district: 'Puri',
    state: 'Odisha',
    lat: 19.8135,
    lng: 85.8312,
    aliases: ['puri', 'पुरी', 'পুরী', 'puri beach', 'chakratirtha'],
  },
  {
    canonicalName: 'Bhubaneswar, Odisha',
    district: 'Khordha',
    state: 'Odisha',
    lat: 20.2961,
    lng: 85.8245,
    aliases: ['bhubaneswar', 'bhubaneshwar', 'भुवनेश्वर', 'ভুবনেশ্বর'],
  },
  {
    canonicalName: 'Balasore, Odisha',
    district: 'Balasore',
    state: 'Odisha',
    lat: 21.4934,
    lng: 86.9135,
    aliases: ['balasore', 'baleswar', 'बालासोर', 'বালেশ্বর', 'chandipur'],
  },
  {
    canonicalName: 'Silchar, Cachar',
    district: 'Cachar',
    state: 'Assam',
    lat: 24.8333,
    lng: 92.7789,
    aliases: ['silchar', 'सिलचर', 'শিলচর', 'tarapur', 'bethukandi'],
  },
  {
    canonicalName: 'Guwahati, Kamrup',
    district: 'Kamrup Metro',
    state: 'Assam',
    lat: 26.1445,
    lng: 91.7362,
    aliases: ['guwahati', 'गुवाहाटी', 'গুয়াহাটি', 'dispur', 'anil nagar', 'zoo road'],
  },
  {
    canonicalName: 'Patna, Bihar',
    district: 'Patna',
    state: 'Bihar',
    lat: 25.5941,
    lng: 85.1376,
    aliases: ['patna', 'पटना', 'পাটনা', 'rajendra nagar', 'kankarbagh', 'danapur'],
  },
  {
    canonicalName: 'Darbhanga, Bihar',
    district: 'Darbhanga',
    state: 'Bihar',
    lat: 26.1542,
    lng: 85.8918,
    aliases: ['darbhanga', 'दरभंगा', 'দারভাঙ্গা', 'laheriasarai'],
  },
];

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Finds an explicit gazetteer match ONLY if one of its aliases appears verbatim
 * (with word-boundary awareness for Latin scripts) inside the given text.
 */
export function matchGazetteerLocation(text: string): {
  entry: GazetteerEntry;
  matchedAlias: string;
} | null {
  if (!text || !text.trim()) return null;
  const normalized = text.toLowerCase();

  // Sort aliases longest-first so "diamond harbour" matches before shorter tokens
  const candidates: Array<{ entry: GazetteerEntry; alias: string }> = [];
  for (const entry of DISASTER_GAZETTEER) {
    for (const alias of entry.aliases) {
      candidates.push({ entry, alias });
    }
  }
  candidates.sort((a, b) => b.alias.length - a.alias.length);

  for (const { entry, alias } of candidates) {
    const isAscii = /^[\x00-\x7F]+$/.test(alias);
    if (isAscii) {
      const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(alias.toLowerCase())}([^a-z0-9]|$)`, 'i');
      if (pattern.test(normalized)) {
        return { entry, matchedAlias: alias };
      }
    } else if (normalized.includes(alias.toLowerCase())) {
      return { entry, matchedAlias: alias };
    }
  }
  return null;
}

/**
 * Resolves a human-edited or AI-extracted location label to a GeoPoint
 * if it maps cleanly to our gazetteer.
 */
export function lookupCoordinatesForLabel(locationLabel: string | null): GeoPoint | null {
  if (!locationLabel) return null;
  const match = matchGazetteerLocation(locationLabel);
  if (!match) return null;
  return {
    lat: match.entry.lat,
    lng: match.entry.lng,
    canonicalName: match.entry.canonicalName,
    district: match.entry.district,
    state: match.entry.state,
  };
}
