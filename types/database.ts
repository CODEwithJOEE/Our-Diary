// Row types for the Supabase tables the app uses.
//
// Hand-written from the columns the code reads/writes. When the schema
// changes, either update this file or regenerate it:
//   npx supabase gen types typescript --project-id <id> > types/supabase.ts
// and derive these from `Database["public"]["Tables"][...]["Row"]`.

export interface AppUser {
  id: string;
  email?: string | null;
}

export interface Couple {
  id: string;
  user_1: string;
  user_2: string | null;
  invite_code: string;
  created_at?: string;

  // Relationship info
  start_date: string | null; // "YYYY-MM-DD"
  user_1_birthday: string | null;
  user_2_birthday: string | null;
  user_1_callsign: string | null;
  user_2_callsign: string | null;

  // Status widget
  user_1_mood: string | null;
  user_2_mood: string | null;
  user_1_battery: number | null;
  user_2_battery: number | null;
  last_miss_you_by: string | null;
  last_miss_you_at: string | null;

  // Theme (hex like "#E17055")
  bg_color: string | null;
  card_color: string | null;
  text_color: string | null;
  primary_color: string | null;
}

export interface Comment {
  id: string;
  entry_id: string;
  user_id: string;
  content: string;
  created_at: string;
}

export interface Entry {
  id: string;
  couple_id: string;
  user_id: string;
  title: string;
  content: string;
  mood: string | null;
  image_url?: string | null; // legacy single photo
  image_urls: string[] | null;
  youtube_url: string | null;
  created_at: string;
  comments?: Comment[];
}

export interface CalendarEvent {
  id: string;
  couple_id: string;
  user_id: string;
  title: string;
  event_date: string; // "YYYY-MM-DD" (may include a time part)
  category: string;
  is_done: boolean | null;
  completed_at: string | null;
  created_at?: string;
}
