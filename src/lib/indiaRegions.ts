export interface RegionLanguageInfo {
  name: string;
  languageCode: string;
  languageLabel: string;
}

export const INDIA_STATES_AND_UTS: RegionLanguageInfo[] = [
  // 28 States
  { name: 'Andhra Pradesh', languageCode: 'te', languageLabel: 'Telugu' },
  { name: 'Arunachal Pradesh', languageCode: 'en', languageLabel: 'English' },
  { name: 'Assam', languageCode: 'as', languageLabel: 'Assamese' },
  { name: 'Bihar', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'Chhattisgarh', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'Goa', languageCode: 'kok', languageLabel: 'Konkani' },
  { name: 'Gujarat', languageCode: 'gu', languageLabel: 'Gujarati' },
  { name: 'Haryana', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'Himachal Pradesh', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'Jharkhand', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'Karnataka', languageCode: 'kn', languageLabel: 'Kannada' },
  { name: 'Kerala', languageCode: 'ml', languageLabel: 'Malayalam' },
  { name: 'Madhya Pradesh', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'Maharashtra', languageCode: 'mr', languageLabel: 'Marathi' },
  { name: 'Manipur', languageCode: 'mni', languageLabel: 'Manipuri' },
  { name: 'Meghalaya', languageCode: 'en', languageLabel: 'English' },
  { name: 'Mizoram', languageCode: 'en', languageLabel: 'English' },
  { name: 'Nagaland', languageCode: 'en', languageLabel: 'English' },
  { name: 'Odisha', languageCode: 'or', languageLabel: 'Odia' },
  { name: 'Punjab', languageCode: 'pa', languageLabel: 'Punjabi' },
  { name: 'Rajasthan', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'Sikkim', languageCode: 'ne', languageLabel: 'Nepali' },
  { name: 'Tamil Nadu', languageCode: 'ta', languageLabel: 'Tamil' },
  { name: 'Telangana', languageCode: 'te', languageLabel: 'Telugu' },
  { name: 'Tripura', languageCode: 'bn', languageLabel: 'Bengali' },
  { name: 'Uttar Pradesh', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'Uttarakhand', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'West Bengal', languageCode: 'bn', languageLabel: 'Bengali' },

  // 8 Union Territories
  { name: 'Andaman and Nicobar Islands', languageCode: 'en', languageLabel: 'English' },
  { name: 'Chandigarh', languageCode: 'pa', languageLabel: 'Punjabi' },
  { name: 'Dadra and Nagar Haveli and Daman and Diu', languageCode: 'gu', languageLabel: 'Gujarati' },
  { name: 'Delhi', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'Jammu and Kashmir', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'Ladakh', languageCode: 'hi', languageLabel: 'Hindi' },
  { name: 'Lakshadweep', languageCode: 'ml', languageLabel: 'Malayalam' },
  { name: 'Puducherry', languageCode: 'ta', languageLabel: 'Tamil' },
];

const REGION_BY_NAME = new Map(
  INDIA_STATES_AND_UTS.map((item) => [item.name.toLowerCase(), item])
);

export function getRegionLanguage(stateOrUt: string): RegionLanguageInfo {
  const matched = REGION_BY_NAME.get(stateOrUt.trim().toLowerCase());
  return (
    matched ?? {
      name: stateOrUt,
      languageCode: 'hi',
      languageLabel: 'Hindi',
    }
  );
}

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

export const isGooglePlacesConfigured = Boolean(GOOGLE_MAPS_KEY);

export async function fetchRegionalTempleName(params: {
  templeName: string;
  city?: string;
  stateOrUt: string;
  latitude?: number;
  longitude?: number;
}): Promise<{ regionalName: string; languageLabel: string }> {
  const region = getRegionLanguage(params.stateOrUt);

  if (!GOOGLE_MAPS_KEY) {
    throw new Error('Add VITE_GOOGLE_MAPS_API_KEY to fetch names from Google Maps.');
  }

  const queryText = [params.templeName.trim(), params.city?.trim(), region.name, 'India']
    .filter(Boolean)
    .join(', ');

  const body: Record<string, unknown> = {
    textQuery: queryText,
    languageCode: region.languageCode,
    regionCode: 'IN',
    maxResultCount: 1,
  };

  if (
    typeof params.latitude === 'number' &&
    typeof params.longitude === 'number' &&
    !Number.isNaN(params.latitude) &&
    !Number.isNaN(params.longitude)
  ) {
    body.locationBias = {
      circle: {
        center: { latitude: params.latitude, longitude: params.longitude },
        radius: 25000,
      },
    };
  }

  const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': GOOGLE_MAPS_KEY,
      'X-Goog-FieldMask': 'places.displayName',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Google Maps lookup failed (${response.status}).`);
  }

  const data = await response.json();
  const displayName = data?.places?.[0]?.displayName?.text?.trim();

  if (!displayName) {
    throw new Error(`No ${region.languageLabel} name found on Google Maps for this shrine.`);
  }

  return {
    regionalName: displayName,
    languageLabel: region.languageLabel,
  };
}