import type { UiLocale } from '../shared/types';

export interface TranslationStrings {
  appName: string;
  navQueue: string;
  navMap: string;
  navTrust: string;
  navReplay: string;
  ctaNewReport: string;
  disclaimerTitle: string;
  disclaimerBody: string;
  heroTitle: string;
  heroSubtitle: string;
  kpiActive: string;
  kpiCritical: string;
  kpiNeedsReview: string;
  kpiVerifiedMap: string;
  composerHeading: string;
  tabSingle: string;
  tabBulk: string;
  placeholderSingle: string;
  placeholderBulk: string;
  submitSingle: string;
  submitBulk: string;
  submitting: string;
  voiceStart: string;
  voiceStop: string;
  voiceUnsupported: string;
  uploadBatch: string;
  filterAll: string;
  filterNeedsVerification: string;
  filterVerified: string;
  filterRejected: string;
  searchPlaceholder: string;
  urgencyAll: string;
  urgencyCritical: string;
  urgencyHigh: string;
  urgencyMedium: string;
  urgencyLow: string;
  btnConfirm: string;
  btnEdit: string;
  btnReject: string;
  statusVerified: string;
  statusNeedsVerification: string;
  statusRejected: string;
  fieldLocation: string;
  fieldPeople: string;
  fieldInjuries: string;
  fieldResources: string;
  fieldReason: string;
  unknownNotStated: string;
  noneStated: string;
  suggestionsHeading: string;
  suggestionsNote: string;
  pipelineTraceToggle: string;
  mergedReportsLabel: string;
  mapTitle: string;
  mapSubtitle: string;
  mapPlottedHeading: string;
  mapWithheldHeading: string;
  trustTitle: string;
  trustSubtitle: string;
  runFastBenchmark: string;
  runLiveBenchmark: string;
  replayTitle: string;
  replaySubtitle: string;
  btnPlay: string;
  btnPause: string;
  btnStep: string;
  btnReset: string;
}

export const TRANSLATIONS: Record<UiLocale, TranslationStrings> = {
  en: {
    appName: 'CrisisSense',
    navQueue: 'Action Queue',
    navMap: 'Crisis Map',
    navTrust: 'Trust & Audit',
    navReplay: 'Simulate Night',
    ctaNewReport: 'New Report',
    disclaimerTitle: 'Decision-Support Prototype Only:',
    disclaimerBody:
      'CrisisSense is not an official emergency dispatch service. In a life-threatening emergency, dial 112 or local emergency services immediately. All resource suggestions require human operator confirmation.',
    heroTitle: 'Emergency Triage Command Center',
    heroSubtitle:
      'Convert raw Hindi, romanized Bengali, and English citizen reports into a ranked, explainable, zero-hallucination action queue.',
    kpiActive: 'Active Incidents',
    kpiCritical: 'Critical Priority',
    kpiNeedsReview: 'Needs Verification',
    kpiVerifiedMap: 'Verified on Map',
    composerHeading: 'Ingest Citizen Reports',
    tabSingle: 'Single Message',
    tabBulk: 'Bulk Batch',
    placeholderSingle:
      'Paste or dictate a raw SMS / WhatsApp report in Hindi, romanized Bengali, English, or mixed script...',
    placeholderBulk:
      'Paste multiple raw citizen messages (one report per line) to triage, deduplicate, and audit in batch...',
    submitSingle: 'Triage Message',
    submitBulk: 'Triage Batch',
    submitting: 'Running 5-Agent Pipeline...',
    voiceStart: 'Voice Input',
    voiceStop: 'Stop Listening',
    voiceUnsupported: 'Voice dictation requires a browser supporting Web Speech API.',
    uploadBatch: 'Import .txt / .csv',
    filterAll: 'All Reports',
    filterNeedsVerification: 'Needs Verification',
    filterVerified: 'Verified',
    filterRejected: 'Rejected',
    searchPlaceholder: 'Search location, message, incident ID...',
    urgencyAll: 'All Priorities',
    urgencyCritical: 'Critical',
    urgencyHigh: 'High',
    urgencyMedium: 'Medium',
    urgencyLow: 'Low',
    btnConfirm: 'Confirm',
    btnEdit: 'Edit',
    btnReject: 'Reject',
    statusVerified: 'Verified',
    statusNeedsVerification: 'Needs human verification',
    statusRejected: 'Rejected',
    fieldLocation: 'Location',
    fieldPeople: 'People Affected',
    fieldInjuries: 'Injuries / Medical',
    fieldResources: 'Resources Needed',
    fieldReason: 'Triage Rationale',
    unknownNotStated: 'Unknown (not stated)',
    noneStated: 'None stated',
    suggestionsHeading: 'Advisory Resource Suggestions',
    suggestionsNote: 'Suggestions only — never auto-dispatched. Operator confirmation required.',
    pipelineTraceToggle: '5-Agent Pipeline Trace',
    mergedReportsLabel: 'Corroborating Reports Merged',
    mapTitle: 'Verified Crisis Map',
    mapSubtitle:
      'Strict zero-hallucination mapping: only operator-confirmed or verified reports with grounded coordinates appear as pins.',
    mapPlottedHeading: 'Plotted on Map (Verified)',
    mapWithheldHeading: 'Withheld from Map (Unverified / No Location)',
    trustTitle: 'Trust, Accuracy & Zero-Hallucination Audit',
    trustSubtitle:
      'Live evaluation metrics across a 15-case labelled multilingual benchmark including missing locations, pranks, and prompt injections.',
    runFastBenchmark: 'Run Guardrail Benchmark',
    runLiveBenchmark: 'Run Live Gemini Benchmark',
    replayTitle: 'Simulate Night — Cyclone Surge Replay',
    replaySubtitle:
      'Stream realistic multilingual storm reports (23:05–00:29 IST) to test live deduplication, PII masking, and adversarial defense.',
    btnPlay: 'Play Replay',
    btnPause: 'Pause',
    btnStep: 'Step Next',
    btnReset: 'Reset Demo Queue',
  },
  hi: {
    appName: 'CrisisSense',
    navQueue: 'एक्शन कतार',
    navMap: 'संकट मानचित्र',
    navTrust: 'विश्वास व ऑडिट',
    navReplay: 'नाइट सिमुलेशन',
    ctaNewReport: 'नई रिपोर्ट',
    disclaimerTitle: 'केवल निर्णय-सहायता प्रोटोटाइप:',
    disclaimerBody:
      'CrisisSense कोई आधिकारिक आपातकालीन सेवा नहीं है। वास्तविक आपात स्थिति में तुरंत 112 डायल करें। सभी संसाधन सुझावों के लिए मानव ऑपरेटर की पुष्टि आवश्यक है।',
    heroTitle: 'आपातकालीन ट्राइएज कमांड सेंटर',
    heroSubtitle:
      'हिंदी, रोमन बांग्ला और अंग्रेज़ी के नागरिक संदेशों को प्राथमिकता-आधारित, सत्यापन योग्य एक्शन कतार में बदलें।',
    kpiActive: 'सक्रिय घटनाएं',
    kpiCritical: 'अति गंभीर',
    kpiNeedsReview: 'सत्यापन आवश्यक',
    kpiVerifiedMap: 'मानचित्र पर सत्यापित',
    composerHeading: 'नागरिक संदेश दर्ज करें',
    tabSingle: 'एकल संदेश',
    tabBulk: 'बल्क बैच',
    placeholderSingle:
      'हिंदी, रोमन बांग्ला या अंग्रेज़ी में कच्चा SMS / WhatsApp संदेश यहाँ लिखें या बोलें...',
    placeholderBulk:
      'कई नागरिक संदेश (प्रति पंक्ति एक) यहाँ पेस्ट करें...',
    submitSingle: 'संदेश विश्लेषण करें',
    submitBulk: 'बैच विश्लेषण करें',
    submitting: '5-एजेंट पाइपलाइन चल रही है...',
    voiceStart: 'आवाज़ इनपुट',
    voiceStop: 'रिकॉर्डिंग रोकें',
    voiceUnsupported: 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है।',
    uploadBatch: '.txt / .csv अपलोड',
    filterAll: 'सभी रिपोर्ट',
    filterNeedsVerification: 'सत्यापन आवश्यक',
    filterVerified: 'सत्यापित',
    filterRejected: 'अस्वीकृत',
    searchPlaceholder: 'स्थान, संदेश या आईडी खोजें...',
    urgencyAll: 'सभी प्राथमिकताएं',
    urgencyCritical: 'अति गंभीर',
    urgencyHigh: 'उच्च',
    urgencyMedium: 'मध्यम',
    urgencyLow: 'निम्न',
    btnConfirm: 'पुष्टि करें',
    btnEdit: 'संपादित करें',
    btnReject: 'अस्वीकार करें',
    statusVerified: 'सत्यापित',
    statusNeedsVerification: 'मानव सत्यापन आवश्यक',
    statusRejected: 'अस्वीकृत',
    fieldLocation: 'स्थान',
    fieldPeople: 'प्रभावित लोग',
    fieldInjuries: 'चोट / चिकित्सा',
    fieldResources: 'आवश्यक संसाधन',
    fieldReason: 'प्राथमिकता का कारण',
    unknownNotStated: 'अज्ञात (उल्लेख नहीं)',
    noneStated: 'कोई उल्लेख नहीं',
    suggestionsHeading: 'सलाहकार टीम सुझाव',
    suggestionsNote: 'केवल सुझाव — स्वचालित डिस्पैच नहीं। ऑपरेटर पुष्टि अनिवार्य।',
    pipelineTraceToggle: '5-एजेंट पाइपलाइन विवरण',
    mergedReportsLabel: 'मर्ज की गई समान रिपोर्ट',
    mapTitle: 'सत्यापित संकट मानचित्र',
    mapSubtitle:
      'केवल सत्यापित स्थान वाली घटनाएं ही मानचित्र पर दिखाई जाती हैं; बिना स्थान या असत्यापित रिपोर्ट बाहर रखी जाती हैं।',
    mapPlottedHeading: 'मानचित्र पर अंकित (सत्यापित)',
    mapWithheldHeading: 'मानचित्र से बाहर (असत्यापित / अज्ञात स्थान)',
    trustTitle: 'विश्वास, सटीकता और शून्य-भ्रम ऑडिट',
    trustSubtitle:
      '15-केस लेबल किए गए बहुभाषी टेस्ट सेट पर सटीकता, भ्रम दर और सुरक्षा मूल्यांकन।',
    runFastBenchmark: 'गार्डरेल बेंचमार्क चलाएं',
    runLiveBenchmark: 'लाइव Gemini बेंचमार्क चलाएं',
    replayTitle: 'नाइट सिमुलेशन — चक्रवात रीप्ले',
    replaySubtitle:
      'रात के तूफान संदेशों को लाइव स्ट्रीम कर डुप्लिकेट मर्ज और सुरक्षा जांच परखें।',
    btnPlay: 'रीप्ले चलाएं',
    btnPause: 'रोकें',
    btnStep: 'अगला संदेश',
    btnReset: 'डेमो रीसेट करें',
  },
  bn: {
    appName: 'CrisisSense',
    navQueue: 'অ্যাকশন তালিকা',
    navMap: 'সংকট মানচিত্র',
    navTrust: 'আস্থা ও অডিট',
    navReplay: 'নাইট রিপ্লে',
    ctaNewReport: 'নতুন রিপোর্ট',
    disclaimerTitle: 'শুধুমাত্র সিদ্ধান্ত-সহায়ক প্রোটোটাইপ:',
    disclaimerBody:
      'CrisisSense কোনো সরকারি জরুরি পরিষেবা নয়। প্রকৃত বিপদে অবিলম্বে ১১২ নম্বরে কল করুন। সমস্ত রিসোর্স পরামর্শের জন্য অপারেটরের অনুমোদন আবশ্যক।',
    heroTitle: 'জরুরি ট্রায়াজ কমান্ড সেন্টার',
    heroSubtitle:
      'বাংলা, হিন্দি ও ইংরেজি নাগরিক বার্তাগুলিকে ব্যাখ্যাযোগ্য ও যাচাইযোগ্য অগ্রাধিকার তালিকায় রূপান্তর করুন।',
    kpiActive: 'সক্রিয় ঘটনা',
    kpiCritical: 'অতি জরুরি',
    kpiNeedsReview: 'যাচাই প্রয়োজন',
    kpiVerifiedMap: 'মানচিত্রে যাচাইকৃত',
    composerHeading: 'নাগরিক বার্তা জমা দিন',
    tabSingle: 'একক বার্তা',
    tabBulk: 'বাল্ক ব্যাচ',
    placeholderSingle:
      'রোমানাইজড বাংলা, হিন্দি বা ইংরেজিতে SMS / WhatsApp বার্তা লিখুন বা বলুন...',
    placeholderBulk:
      'একাধিক নাগরিক বার্তা (প্রতি লাইনে একটি) এখানে পেস্ট করুন...',
    submitSingle: 'বার্তা বিশ্লেষণ করুন',
    submitBulk: 'ব্যাচ বিশ্লেষণ করুন',
    submitting: '৫-এজেন্ট পাইপলাইন চলছে...',
    voiceStart: 'ভয়েস ইনপুট',
    voiceStop: 'থামান',
    voiceUnsupported: 'এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়।',
    uploadBatch: '.txt / .csv আপলোড',
    filterAll: 'সব রিপোর্ট',
    filterNeedsVerification: 'যাচাই প্রয়োজন',
    filterVerified: 'যাচাইকৃত',
    filterRejected: 'বাতিল',
    searchPlaceholder: 'অবস্থান, বার্তা বা আইডি খুঁজুন...',
    urgencyAll: 'সব অগ্রাধিকার',
    urgencyCritical: 'অতি জরুরি',
    urgencyHigh: 'উচ্চ',
    urgencyMedium: 'মাঝারি',
    urgencyLow: 'নিম্ন',
    btnConfirm: 'নিশ্চিত করুন',
    btnEdit: 'সম্পাদনা',
    btnReject: 'বাতিল করুন',
    statusVerified: 'যাচাইকৃত',
    statusNeedsVerification: 'মানব যাচাই প্রয়োজন',
    statusRejected: 'বাতিল',
    fieldLocation: 'অবস্থান',
    fieldPeople: 'আক্রান্ত মানুষ',
    fieldInjuries: 'আঘাত / চিকিৎসা',
    fieldResources: 'প্রয়োজনীয় সামগ্রী',
    fieldReason: 'অগ্রাধিকারের কারণ',
    unknownNotStated: 'অজানা (উল্লেখ নেই)',
    noneStated: 'উল্লেখ নেই',
    suggestionsHeading: 'পরামর্শমূলক উদ্ধার দল',
    suggestionsNote: 'শুধুমাত্র পরামর্শ — স্বয়ংক্রিয় ডিসপ্যাচ নয়। অপারেটর অনুমোদন আবশ্যক।',
    pipelineTraceToggle: '৫-এজেন্ট পাইপলাইন বিবরণ',
    mergedReportsLabel: 'একত্রিত অনুরূপ রিপোর্ট',
    mapTitle: 'যাচাইকৃত সংকট মানচিত্র',
    mapSubtitle:
      'শুধুমাত্র যাচাইকৃত অবস্থানযুক্ত ঘটনাই মানচিত্রে পিন করা হয়; অবস্থানহীন বা অযাচাইকৃত রিপোর্ট বাদ রাখা হয়।',
    mapPlottedHeading: 'মানচিত্রে চিহ্নিত (যাচাইকৃত)',
    mapWithheldHeading: 'মানচিত্রের বাইরে (অযাচাইকৃত / অবস্থানহীন)',
    trustTitle: 'আস্থা, নির্ভুলতা ও শূন্য-ভ্রম অডিট',
    trustSubtitle:
      '১৫টি লেবেলযুক্ত বহুভাষী টেস্ট কেসের উপর নির্ভুলতা, ভ্রম হার ও নিরাপত্তা মূল্যায়ন।',
    runFastBenchmark: 'গার্ডরেল বেঞ্চমার্ক চালান',
    runLiveBenchmark: 'লাইভ Gemini বেঞ্চমার্ক চালান',
    replayTitle: 'নাইট রিপ্লে — ঘূর্ণিঝড় সিমুলেশন',
    replaySubtitle:
      'রাতের ঝড়ের বাস্তব বার্তা লাইভ স্ট্রিম করে ডুপ্লিকেট মার্জ ও সুরক্ষা পরীক্ষা করুন।',
    btnPlay: 'রিপ্লে চালান',
    btnPause: 'বিরতি',
    btnStep: 'পরবর্তী বার্তা',
    btnReset: 'ডেমো রিসেট করুন',
  },
};
