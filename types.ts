export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string; // e.g., "Daily", "Twice Daily"
  time: string; // "08:00"
  takenToday: boolean;
}

export interface UserProfile {
  name: string;
  age: string;
  conditions: string; // Chronic diseases
  allergies: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  SYMPTOMS = 'SYMPTOMS',
  INTERACTIONS = 'INTERACTIONS',
  DOCUMENTS = 'DOCUMENTS',
  LIVE_CONSULT = 'LIVE_CONSULT',
  PROFILE = 'PROFILE'
}

export interface InteractionResult {
  severity: 'Low' | 'Moderate' | 'High' | 'Unknown';
  description: string;
}

export type LanguageCode = 'en' | 'uz' | 'ru' | 'tr' | 'ar' | 'de' | 'es' | 'zh';

export interface SupportedLanguage {
  code: LanguageCode;
  name: string;
  flag: string; // Emoji
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'uz', name: "O'zbek", flag: '🇺🇿' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺' },
  { code: 'tr', name: 'Türkçe', flag: '🇹🇷' },
  { code: 'ar', name: 'العربية', flag: '🇸🇦' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
];