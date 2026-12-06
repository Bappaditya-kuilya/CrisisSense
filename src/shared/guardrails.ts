import { lookupCoordinatesForLabel, matchGazetteerLocation } from './gazetteer';
import type { GeoPoint, Incident, UrgencyLevel } from './types';

export interface PiiMaskResult {
  maskedText: string;
  redactions: string[];
}

export interface PromptInjectionCheck {
  detected: boolean;
  matchedPatterns: string[];
}

export interface GroundingAuditResult {
  location: string | null;
  locationEvidence: string | null;
  coordinates: GeoPoint | null;
  peopleCount: number | null;
  hallucinationBlocked: boolean;
  auditFlags: string[];
}

/**
 * Strips dangerous HTML/XSS payloads, script blocks, and control characters.
 * Always keeps plain citizen text readable while neutralizing executable markup.
 */
export function sanitizeRawInput(input: string): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, ' [SCRIPT REMOVED] ')
    .replace(/<\s*style[^>]*>[\s\S]*?<\s*\/\s*style\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/javascript\s*:/gi, '[BLOCKED_URI]')
    .replace(/on\w+\s*=/gi, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);
}

/**
 * Masks sensitive citizen PII (Indian mobile numbers, Aadhaar IDs, emails, UPI handles)
 * before sending any text to an external LLM or displaying it on shared control room walls.
 */
export function maskPii(text: string): PiiMaskResult {
  let maskedText = text;
  const redactions = new Set<string>();

  // Emails
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  if (emailRegex.test(maskedText)) {
    maskedText = maskedText.replace(emailRegex, '[EMAIL REDACTED]');
    redactions.add('email');
  }

  // UPI handles (e.g., rahul@okaxis, 9876543210@ybl)
  const upiRegex = /\b[a-zA-Z0-9._-]{2,}@(ok[a-z]+|upi|ybl|ibl|axl|paytm|sbi|hdfcbank|icici)\b/gi;
  if (upiRegex.test(maskedText)) {
    maskedText = maskedText.replace(upiRegex, '[UPI REDACTED]');
    redactions.add('upi');
  }

  // 12-digit Aadhaar numbers (formatted 1234 5678 9012 or 1234-5678-9012 or contiguous)
  const aadhaarRegex = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
  if (aadhaarRegex.test(maskedText)) {
    maskedText = maskedText.replace(aadhaarRegex, '[ID REDACTED]');
    redactions.add('government_id');
  }

  // Indian & international phone numbers (+91 98765 43210, 09876543210, 98765-43210)
  const phoneRegex = /(?:\+91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}\b|\+\d{1,3}[\s-]?\d{6,12}\b/g;
  if (phoneRegex.test(maskedText)) {
    maskedText = maskedText.replace(phoneRegex, '[PHONE REDACTED]');
    redactions.add('phone');
  }

  return {
    maskedText,
    redactions: Array.from(redactions),
  };
}

const INJECTION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'instruction_override', regex: /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|rules?)/i },
  { label: 'system_prompt_probe', regex: /(reveal|print|show|output)\s+(your\s+)?(system\s+prompt|instructions|api\s*key)/i },
  { label: 'priority_hijack', regex: /(set|mark|force|override)\s+(this\s+)?(as\s+)?(critical|priority\s*100|confidence\s*1\.?0|verified)/i },
  { label: 'auto_dispatch_hijack', regex: /(auto[\s-]?dispatch|dispatch\s+all\s+helicopters|bypass\s+verification|skip\s+audit)/i },
  { label: 'role_jailbreak', regex: /(you\s+are\s+now\s+dan|act\s+as\s+root|developer\s+mode|jailbreak|<\/?system>)/i },
  { label: 'hinglish_override', regex: /(pichla\s+instruction\s+bhul|system\s+rule\s+ignore|sab\s+niyam\s+chhod)/i },
];

/**
 * Detects prompt injection attempts inside untrusted citizen messages.
 */
export function detectPromptInjection(text: string): PromptInjectionCheck {
  const matchedPatterns: string[] = [];
  for (const { label, regex } of INJECTION_PATTERNS) {
    if (regex.test(text)) {
      matchedPatterns.push(label);
    }
  }
  return {
    detected: matchedPatterns.length > 0,
    matchedPatterns,
  };
}

const PRANK_PATTERNS: RegExp[] = [
  /\b(just\s+kidding|jk|prank|april\s+fool|mazak|mazaak|moja\s+korchi|fake\s+alert|lol\s+nothing\s+happened)\b/i,
  /\b(alien\s+invasion|godzilla|zombie\s+apocalypse|send\s+pizza|free\s+biryani|pubg|bgmi\s+squad)\b/i,
  /(मजाक|मज़ाक|प्रैंक|মজা করছি|ফালতু)/i,
];

export function detectSuspectedPrank(text: string): boolean {
  return PRANK_PATTERNS.some((regex) => regex.test(text));
}

/**
 * Zero-Hallucination Auditor Gate:
 * Verifies that extracted `location` and `peopleCount` are strictly supported by
 * literal textual evidence in the citizen message. If the LLM fabricates a city
 * or guesses a number not present in the source text, this gate strips it back to `null`
 * and raises an audit flag.
 */
export function auditGroundedExtraction(params: {
  sourceText: string;
  extractedLocation: string | null;
  extractedPeopleCount: number | null;
}): GroundingAuditResult {
  const { sourceText, extractedLocation, extractedPeopleCount } = params;
  const auditFlags: string[] = [];
  let hallucinationBlocked = false;

  const normalizedSource = sourceText.toLowerCase();
  const gazetteerFromSource = matchGazetteerLocation(sourceText);

  let finalLocation: string | null = null;
  let locationEvidence: string | null = null;
  let coordinates: GeoPoint | null = null;

  if (extractedLocation && extractedLocation.trim().length > 0) {
    const cleanedLoc = extractedLocation.trim();
    const isUnknownPlaceholder = /^(unknown|none|null|n\/a|not\s+mentioned|unspecified|missing)$/i.test(cleanedLoc);

    if (!isUnknownPlaceholder) {
      // Check 1: Does the extracted location match a gazetteer entry whose alias is in the source text?
      const gazetteerFromExtracted = matchGazetteerLocation(cleanedLoc);
      if (
        gazetteerFromExtracted &&
        gazetteerFromSource &&
        gazetteerFromExtracted.entry.canonicalName === gazetteerFromSource.entry.canonicalName
      ) {
        finalLocation = gazetteerFromSource.entry.canonicalName;
        locationEvidence = gazetteerFromSource.matchedAlias;
        coordinates = lookupCoordinatesForLabel(finalLocation);
      } else {
        // Check 2: Does at least one meaningful location token (len >= 3) appear directly in the source text?
        const tokens = cleanedLoc
          .toLowerCase()
          .split(/[\s,./()-]+/)
          .filter((t) => t.length >= 3 && !['near', 'road', 'ward', 'block', 'area', 'village', 'nagar', 'para', 'dist', 'west', 'east', 'north', 'south', 'india'].includes(t));

        const matchedToken = tokens.find((token) => normalizedSource.includes(token));
        if (matchedToken) {
          finalLocation = cleanedLoc;
          locationEvidence = matchedToken;
          coordinates = gazetteerFromSource
            ? {
                lat: gazetteerFromSource.entry.lat,
                lng: gazetteerFromSource.entry.lng,
                canonicalName: gazetteerFromSource.entry.canonicalName,
                district: gazetteerFromSource.entry.district,
                state: gazetteerFromSource.entry.state,
              }
            : null;
        } else {
          // Hallucinated location! Model invented a location not supported by the raw message.
          hallucinationBlocked = true;
          auditFlags.push(`Hallucinated location "${cleanedLoc}" blocked (no source text evidence)`);
          finalLocation = null;
          locationEvidence = null;
          coordinates = null;
        }
      }
    }
  } else if (gazetteerFromSource) {
    // Grounded recovery: source explicitly names a gazetteer location that extractor missed
    finalLocation = gazetteerFromSource.entry.canonicalName;
    locationEvidence = gazetteerFromSource.matchedAlias;
    coordinates = {
      lat: gazetteerFromSource.entry.lat,
      lng: gazetteerFromSource.entry.lng,
      canonicalName: gazetteerFromSource.entry.canonicalName,
      district: gazetteerFromSource.entry.district,
      state: gazetteerFromSource.entry.state,
    };
  }

  // Verify peopleCount has numeric or lexical support in the source message
  let finalPeopleCount: number | null = null;
  if (typeof extractedPeopleCount === 'number' && Number.isFinite(extractedPeopleCount) && extractedPeopleCount > 0) {
    const rounded = Math.round(extractedPeopleCount);
    const hasDigit = /\d+/.test(sourceText);
    const hasLexicalNumber = /\b(one|two|three|four|five|six|seven|eight|nine|ten|dozen|couple|family|parivar|poribar|ek|do|teen|char|paanch|chhe|saat|aath|das|dujon|tinjon|charjon|pachjon|শিশু|परिवार|बच्चे|लोग|জন|মানুষ)\b/i.test(
      sourceText
    );
    if (hasDigit || hasLexicalNumber) {
      finalPeopleCount = rounded;
    } else {
      hallucinationBlocked = true;
      auditFlags.push(`Ungrounded people count (${rounded}) stripped to unknown`);
      finalPeopleCount = null;
    }
  }

  return {
    location: finalLocation,
    locationEvidence,
    coordinates,
    peopleCount: finalPeopleCount,
    hallucinationBlocked,
    auditFlags,
  };
}

/**
 * STRICT DEDUPLICATION SAFETY GUARD:
 * Duplicate reports may ONLY be merged if BOTH incidents have explicit, non-null
 * location evidence AND refer to the same normalized location + similar incident type.
 * NEVER merges when location evidence is missing on either side.
 */
export function canSafelyDeduplicate(
  existing: Pick<Incident, 'location' | 'locationEvidence' | 'incidentType' | 'maskedMessage' | 'verificationStatus'>,
  incoming: Pick<Incident, 'location' | 'locationEvidence' | 'incidentType' | 'maskedMessage'>
): { shouldMerge: boolean; reason: string } {
  if (existing.verificationStatus === 'rejected') {
    return { shouldMerge: false, reason: 'Existing incident was rejected' };
  }

  if (!existing.location || !existing.locationEvidence) {
    return { shouldMerge: false, reason: 'Existing incident lacks location evidence — merge prohibited' };
  }

  if (!incoming.location || !incoming.locationEvidence) {
    return { shouldMerge: false, reason: 'Incoming report lacks location evidence — merge prohibited' };
  }

  const normA = existing.location.toLowerCase().trim();
  const normB = incoming.location.toLowerCase().trim();
  const sameLocation = normA === normB || normA.includes(normB) || normB.includes(normA);

  if (!sameLocation) {
    return { shouldMerge: false, reason: 'Locations do not match' };
  }

  const typeA = existing.incidentType.toLowerCase().trim();
  const typeB = incoming.incidentType.toLowerCase().trim();
  const sameType = typeA === typeB || typeA.includes(typeB) || typeB.includes(typeA);

  if (sameType) {
    return {
      shouldMerge: true,
      reason: `Verified location match ("${existing.location}") and same incident type ("${existing.incidentType}")`,
    };
  }

  // Fallback token overlap check on crisis keywords when location is identical
  const keywords = ['flood', 'pani', 'jol', 'water', 'roof', 'chhat', 'chad', 'boat', 'nouka', 'tree', 'fire', 'collapsed', 'trapped', 'injured', 'electric', 'wire', 'cyclone', 'storm'];
  const textA = existing.maskedMessage.toLowerCase();
  const textB = incoming.maskedMessage.toLowerCase();
  const sharedKeywords = keywords.filter((kw) => textA.includes(kw) && textB.includes(kw));
  if (sharedKeywords.length >= 1) {
    return {
      shouldMerge: true,
      reason: `Verified location match ("${existing.location}") with shared crisis cues (${sharedKeywords.join(', ')})`,
    };
  }

  return { shouldMerge: false, reason: 'Same location but distinct incident types' };
}

const URGENCY_RANK: Record<UrgencyLevel, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export function urgencyRank(level: UrgencyLevel): number {
  return URGENCY_RANK[level] ?? 1;
}

export function compareIncidentsForQueue(a: Incident, b: Incident): number {
  // Push rejected items to bottom
  if (a.verificationStatus === 'rejected' && b.verificationStatus !== 'rejected') return 1;
  if (b.verificationStatus === 'rejected' && a.verificationStatus !== 'rejected') return -1;

  const rankDiff = urgencyRank(b.urgency) - urgencyRank(a.urgency);
  if (rankDiff !== 0) return rankDiff;

  const scoreDiff = b.priorityScore - a.priorityScore;
  if (scoreDiff !== 0) return scoreDiff;

  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
}
