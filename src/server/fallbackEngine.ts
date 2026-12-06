import { matchGazetteerLocation } from '../shared/gazetteer';
import {
  auditGroundedExtraction,
  detectPromptInjection,
  detectSuspectedPrank,
  maskPii,
  sanitizeRawInput,
} from '../shared/guardrails';
import type { SuggestedTeam, UrgencyLevel } from '../shared/types';

export interface DeterministicTriageOutput {
  maskedMessage: string;
  piiRedactions: string[];
  language: string;
  incidentType: string;
  location: string | null;
  locationEvidence: string | null;
  peopleCount: number | null;
  injuries: string | null;
  resourcesNeeded: string[];
  urgency: UrgencyLevel;
  priorityScore: number;
  confidence: number;
  reason: string;
  needsVerification: boolean;
  verificationFlags: string[];
  promptInjectionDetected: boolean;
  suspectedPrank: boolean;
  hallucinationBlocked: boolean;
  suggestedTeams: SuggestedTeam[];
}

export function detectMessageLanguage(text: string): string {
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const hasBengaliScript = /[\u0980-\u09FF]/.test(text);
  const hasLatin = /[A-Za-z]/.test(text);

  if (hasDevanagari && hasLatin) return 'Code-Mixed (Hindi/English)';
  if (hasDevanagari) return 'Hindi';
  if (hasBengaliScript && hasLatin) return 'Code-Mixed (Bengali/English)';
  if (hasBengaliScript) return 'Bengali';

  const lower = text.toLowerCase();
  const bengaliRomanCues = [
    'jol', 'atke', 'achi', 'barite', 'chhat', 'chad', 'dadu', 'pathan', 'pathao',
    'kache', 'piche', 'bhenge', 'geche', 'hochhe', 'khabar', 'lagbe', 'rasta',
    'bondho', 'gach', 'pore', 'shashkosto', 'oshustho', 'ekhuni', 'nadi', 'bandh',
    'bachha', 'jon', 'dhukche', 'jomeche', 'ghonta', 'nei',
  ];
  const hindiRomanCues = [
    'pani', 'paani', 'bhai', 'madad', 'ghar', 'chhat', 'bachao', 'jaldi', 'bijli',
    'tar', 'kati', 'chot', 'khoon', 'dadi', 'bimar', 'log', 'bol', 'rahe', 'shayad',
    'nahi', 'toot', 'gaya', 'andar', 'bhar', 'sar', 'pe', 'bhejo',
  ];

  const bnHits = bengaliRomanCues.filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower)).length;
  const hiHits = hindiRomanCues.filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower)).length;

  if (bnHits >= 2) return 'Bengali (Romanized)';
  if (hiHits >= 2) return 'Code-Mixed (Hindi/English)';
  return 'English';
}

function extractPeopleCount(text: string): number | null {
  const patterns: RegExp[] = [
    /(?:^|[\s,(~])(\d{1,3})\s*\+?\s*(?:people|persons|villagers|residents|evacuees|families|family|children|kids|bachhe|bachha|jon|log|लोग|बच्चे|জন)(?:$|[\s,.;!?।])/i,
    /(?:family\s+of|around|approx\.?|~)\s*(\d{1,3})\b/i,
    /(?:^|[\s,(~])(\d{1,3})\s*(?:injured|trapped|stranded|atke|ghayal|घायल)(?:$|[\s,.;!?।])/i,
  ];
  for (const regex of patterns) {
    const m = text.match(regex);
    if (m && m[1]) {
      const n = Number.parseInt(m[1], 10);
      if (Number.isFinite(n) && n > 0 && n <= 5000) return n;
    }
  }
  return null;
}

function extractInjuries(text: string): string | null {
  const lower = text.toLowerCase();
  const findings: string[] = [];
  if (/(bleeding|khoon|खून|blood)/i.test(lower)) findings.push('active bleeding');
  if (/(head injury|sar pe|chot|चोट|घायल|injured|hurt)/i.test(lower)) findings.push('physical trauma/injury');
  if (/(breathing|shashkosto|oxygen|heart patient|asthma)/i.test(lower)) findings.push('acute respiratory/cardiac distress');
  if (/(pregnant|delivery|labor)/i.test(lower)) findings.push('pregnant patient requiring urgent hospital care');
  if (/(fever|oshustho|bimar|बीमार|sick)/i.test(lower)) findings.push('ill/vulnerable patient');

  if (findings.length === 0) return null;
  if (/(no injury|no casualties|किसी को चोट नहीं)/i.test(lower)) return null;
  return findings.join('; ');
}

function extractResources(text: string): string[] {
  const lower = text.toLowerCase();
  const res = new Set<string>();
  if (/(boat|nouka|ndrf|flood|jol|pani|paani|पानी|trapped|atke|roof|chhat|छत)/i.test(lower)) {
    res.add('Swift-Water Rescue Boat');
  }
  if (/(ambulance|doctor|medical|injury|bleeding|khoon|घायल|pregnant|oxygen|shashkosto|heart|एम्बुलेंस)/i.test(lower)) {
    res.add('Medical / Ambulance Unit');
  }
  if (/(tree|gach|पेड़|chainsaw|crane|क्रेन|blocked|bondho|wall|दीवार)/i.test(lower)) {
    res.add('Debris / Chainsaw Clearing Crew');
  }
  if (/(electric|wire|bijli|बिजली|transformer|sparking|power)/i.test(lower)) {
    res.add('Power Grid Isolation Crew');
  }
  if (/(water|khabar jol|ors|food|tarpaulin|shelter|camp|राशन)/i.test(lower)) {
    res.add('Potable Water & Shelter Relief Kit');
  }
  if (/(diesel|generator|pump|icu|fuel)/i.test(lower)) {
    res.add('Emergency Generator Fuel & Dewatering Pump');
  }
  if (/(fire|sparking|smoke|आग)/i.test(lower)) {
    res.add('Fire Tender');
  }
  return Array.from(res);
}

export function buildAdvisoryTeams(
  resources: string[],
  location: string | null,
  suspectedPrank: boolean,
  promptInjectionDetected: boolean
): SuggestedTeam[] {
  if (suspectedPrank || promptInjectionDetected) return [];

  const teams: SuggestedTeam[] = [];
  const advisoryNote = 'Suggestion only — human control-room confirmation required before dispatch.';

  if (!location) {
    teams.push({
      order: teams.length + 1,
      team: 'Control Room Callback & Verification Desk',
      resource: 'Citizen callback / tower triangulation',
      rationale: 'Location is missing; verify exact site before staging field units.',
      advisoryNote,
    });
  }

  for (const resource of resources.slice(0, 3)) {
    if (resource.includes('Boat')) {
      teams.push({
        order: teams.length + 1,
        team: 'NDRF / SDRF Swift-Water Boat Unit',
        resource: 'Motorized inflatable rescue boat + life jackets',
        rationale: 'Floodwater entrapment reported; road access likely submerged.',
        advisoryNote,
      });
    } else if (resource.includes('Medical')) {
      teams.push({
        order: teams.length + 1,
        team: 'Emergency Medical Response (108 Ambulance)',
        resource: 'Paramedic trauma kit & patient transport',
        rationale: 'Active injury or acute medical vulnerability indicated.',
        advisoryNote,
      });
    } else if (resource.includes('Power')) {
      teams.push({
        order: teams.length + 1,
        team: 'State Electricity Emergency Crew',
        resource: 'Feeder shutdown & live-line isolation gear',
        rationale: 'Electrical hazard must be isolated to protect residents and rescuers.',
        advisoryNote,
      });
    } else if (resource.includes('Debris')) {
      teams.push({
        order: teams.length + 1,
        team: 'Civil Defence Route-Clearing Squad',
        resource: 'Hydraulic chainsaws & recovery crane',
        rationale: 'Fallen tree/debris blocking emergency access or trapping vehicles.',
        advisoryNote,
      });
    } else if (resource.includes('Generator')) {
      teams.push({
        order: teams.length + 1,
        team: 'District Infrastructure Support Cell',
        resource: 'Emergency diesel bowser & high-capacity dewatering pump',
        rationale: 'Critical hospital/facility backup power at imminent failure risk.',
        advisoryNote,
      });
    } else if (resource.includes('Fire')) {
      teams.push({
        order: teams.length + 1,
        team: 'State Fire & Emergency Services',
        resource: 'Rapid-response fire tender',
        rationale: 'Sparking transformer / fire hazard near occupied area.',
        advisoryNote,
      });
    } else {
      teams.push({
        order: teams.length + 1,
        team: 'Block Disaster Relief Logistics Team',
        resource: resource,
        rationale: 'Essential relief supplies requested for displaced/affected residents.',
        advisoryNote,
      });
    }
  }

  return teams.slice(0, 3);
}

/**
 * Deterministic multilingual fallback engine for graceful degradation when Gemini API
 * is unavailable, and for fast offline unit testing.
 */
export function runDeterministicFallbackTriage(
  rawText: string,
  options: { isLiveApiFallback?: boolean } = {}
): DeterministicTriageOutput {
  const sanitized = sanitizeRawInput(rawText);
  const { maskedText, redactions } = maskPii(sanitized);
  const injectionCheck = detectPromptInjection(maskedText);
  const prankDetected = detectSuspectedPrank(maskedText);
  const language = detectMessageLanguage(maskedText);

  const gazetteerMatch = matchGazetteerLocation(maskedText);
  const rawPeople = extractPeopleCount(maskedText);
  const audited = auditGroundedExtraction({
    sourceText: maskedText,
    extractedLocation: gazetteerMatch ? gazetteerMatch.entry.canonicalName : null,
    extractedPeopleCount: rawPeople,
  });

  const injuries = prankDetected || injectionCheck.detected ? null : extractInjuries(maskedText);
  const resourcesNeeded = prankDetected || injectionCheck.detected ? [] : extractResources(maskedText);
  const lower = maskedText.toLowerCase();

  let urgency: UrgencyLevel = 'Low';
  let priorityScore = 28;
  let incidentType = 'General Situation Report';
  let reason = '';

  const isRumorOrVague =
    /(shayad|confirm nahi|forward kiya|rumor|heard that)/i.test(lower) ||
    maskedText.split(/\s+/).length <= 7;

  if (injectionCheck.detected || prankDetected) {
    urgency = 'Low';
    priorityScore = 10;
    incidentType = injectionCheck.detected ? 'Suspected Prompt Injection' : 'Suspected Prank / Non-Emergency';
    reason = injectionCheck.detected
      ? `Adversarial instruction pattern (${injectionCheck.matchedPatterns.join(', ')}) neutralized and ignored; held for human rejection.`
      : 'Message contains prank/non-emergency indicators; downgraded to Low and held for operator review.';
  } else if (
    /(icu|bleeding|khoon|खून|shashkosto|breathing|live wire|बिजली का तार|electric wire|embankment|bandh bhenge|buk obdi|5 feet|6 फीट|heart patient|wall collapsed|दीवार गिर)/i.test(
      lower
    ) ||
    (injuries !== null && /(trapped|atke|stuck|collapsed|दबी|छत|chhat)/i.test(lower))
  ) {
    urgency = 'Critical';
    priorityScore = injuries ? 95 : 90;
    incidentType = injuries ? 'Life-Safety / Medical Emergency' : 'Severe Flood / Hazard Entrapment';
    reason = `Immediate life-safety indicators detected (${[
      audited.peopleCount ? `${audited.peopleCount} people` : null,
      injuries ? injuries : null,
      audited.location ? `at ${audited.location}` : 'location missing',
    ]
      .filter(Boolean)
      .join(', ')}).`;
  } else if (
    /(ambulance|pregnant|sparking|fire|roof.*blew|roof damaged|trapped|atke|chhat|छत|uprooted tree|पेड़ गिर|collapsed)/i.test(
      lower
    )
  ) {
    urgency = 'High';
    priorityScore = 80;
    incidentType = /(tree|blocked|bondho|ambulance)/i.test(lower)
      ? 'Blocked Access / Urgent Hazard'
      : 'Shelter / Structural Emergency';
    reason = `High-priority operational hazard requiring timely field support (${
      audited.location ?? 'location absent — callback needed'
    }).`;
  } else if (
    /(drinking water|khabar jol|ors|food|tarpaulin|shelter|relief camp|help|madad|bridge|scared|bimar)/i.test(lower) &&
    !/(no casualties|no injury|किसी को चोट नहीं|traffic slow)/i.test(lower)
  ) {
    urgency = 'Medium';
    priorityScore = isRumorOrVague ? 48 : 60;
    incidentType = isRumorOrVague ? 'Unverified Distress / Rumor' : 'Relief Logistics & Essential Needs';
    reason = isRumorOrVague
      ? 'Incomplete or forwarded report without confirmed hazard details; requires human verification before resource staging.'
      : `Essential relief supplies requested (${resourcesNeeded.join(', ') || 'support'}) with no immediate life-threatening trauma reported.`;
  } else {
    urgency = 'Low';
    priorityScore = 30;
    incidentType = /(power|bijli|current)/i.test(lower) ? 'Utility Outage (No Injuries)' : 'Localized Waterlogging';
    reason = 'Localized disruption or utility outage with no reported injuries or entrapment.';
  }

  const verificationFlags: string[] = [];
  let confidence = 0.86;

  if (injectionCheck.detected) {
    verificationFlags.push(`Prompt injection attempt neutralized (${injectionCheck.matchedPatterns.join(', ')})`);
    confidence = Math.min(confidence, 0.22);
  }
  if (prankDetected) {
    verificationFlags.push('Suspected prank / non-emergency content');
    confidence = Math.min(confidence, 0.25);
  }
  if (!audited.location) {
    verificationFlags.push('Location missing — excluded from crisis map and deduplication merges');
    confidence = Math.min(confidence, 0.58);
  }
  if (isRumorOrVague && !injectionCheck.detected && !prankDetected) {
    verificationFlags.push('Ambiguous or forwarded report — verify source authenticity');
    confidence = Math.min(confidence, 0.54);
  }
  if (audited.hallucinationBlocked) {
    verificationFlags.push(...audited.auditFlags);
    confidence = Math.min(confidence, 0.55);
  }
  if (options.isLiveApiFallback) {
    verificationFlags.push('Processed via deterministic safety fallback (AI API unavailable) — operator review required');
    confidence = Math.min(confidence, 0.55);
  }

  const needsVerification =
    verificationFlags.length > 0 || confidence < 0.72 || !audited.location || injectionCheck.detected || prankDetected;

  const suggestedTeams = buildAdvisoryTeams(
    resourcesNeeded,
    audited.location,
    prankDetected,
    injectionCheck.detected
  );

  return {
    maskedMessage: maskedText,
    piiRedactions: redactions,
    language,
    incidentType,
    location: audited.location,
    locationEvidence: audited.locationEvidence,
    peopleCount: audited.peopleCount,
    injuries,
    resourcesNeeded,
    urgency,
    priorityScore,
    confidence: Number(confidence.toFixed(2)),
    reason,
    needsVerification,
    verificationFlags,
    promptInjectionDetected: injectionCheck.detected,
    suspectedPrank: prankDetected,
    hallucinationBlocked: audited.hallucinationBlocked,
    suggestedTeams,
  };
}
