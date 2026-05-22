export interface Language {
  name: string;
  label: string;
  native: string;
}

export const SUPPORTED_LANGUAGES: Language[] = [
  { name: 'hindi', label: 'Hindi', native: 'हिन्दी' },
  { name: 'marathi', label: 'Marathi', native: 'मराठी' },
  { name: 'gujarati', label: 'Gujarati', native: 'ગુજરાતી' },
  { name: 'odia', label: 'Odia', native: 'ଓଡ଼ିଆ' },
  { name: 'telugu', label: 'Telugu', native: 'తెలుగు' },
  { name: 'bengali', label: 'Bengali', native: 'বাংলা' },
  { name: 'tamil', label: 'Tamil', native: 'தமிழ்' },
  { name: 'kannada', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { name: 'malayalam', label: 'Malayalam', native: 'മലയാളം' },
  { name: 'punjabi', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  { name: 'urdu', label: 'Urdu', native: 'اردو' },
  { name: 'assamese', label: 'Assamese', native: 'অসমীয়া' },
  { name: 'sanskrit', label: 'Sanskrit', native: 'संस्कृतम्' },
  { name: 'english', label: 'English', native: 'English' },
];

export const getLanguageByLabel = (label: string) => 
  SUPPORTED_LANGUAGES.find(l => l.label.toLowerCase() === label.toLowerCase()) || SUPPORTED_LANGUAGES[0];
