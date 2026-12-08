export type TempleCategory =
  | 'char_dham'
  | 'chota_char_dham'
  | 'jyotirlinga'
  | 'shakti_peetha'
  | 'sapta_puri'
  | 'famous';

export type ModerationStatus = 'pending' | 'approved' | 'rejected';

export interface TempleTimings {
  morning: string;
  evening: string;
  seasonal_note?: string;
}

export interface PilgrimInfo {
  darshan_booking_url?: string;
  dress_code: string;
  nearest_rail: string;
  nearest_airport: string;
  best_season: string;
  special_notes?: string;
}

export interface Temple {
  id: string;
  slug: string;
  name: string;
  sanskrit_name?: string | null;
  deity: string;
  categories: TempleCategory[];
  state: string;
  city: string;
  latitude: number;
  longitude: number;
  image_url?: string | null;
  itihasa_summary: string;
  scriptural_sources: string[];
  address: string;
  official_website?: string;
  timings: TempleTimings;
  pilgrim_info: PilgrimInfo;
  status: ModerationStatus;
  submitted_by?: string | null;
  contributor_username?: string | null;
  contributor_name?: string | null;
  created_at?: string;
}

export interface UserProfile {
  id: string;
  first_name: string;
  last_name: string;
  username?: string | null;
  role: 'user' | 'admin';
  approved_contributions_count: number;
}