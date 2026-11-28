/**
 * FoodieExpress Supabase Centralized Cloud Database & Realtime Configuration
 * Compatible with Supabase Free-Tier (PostgreSQL, Supabase Auth, Supabase Realtime).
 * 
 * - Only the public Anon Key is used on the frontend.
 * - Sensitive service-role keys are NEVER exposed here.
 * - Database access is protected by Supabase Row Level Security (RLS).
 */
(() => {
  // ── Enter your Supabase Project URL and Anon (Public) Key ──────────────────
  // Found in Supabase Dashboard -> Project Settings -> API
  const SUPABASE_URL = "https://YOUR_PROJECT_ID.supabase.co";
  const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";

  let client = null;
  let isConfigured = false;

  const isValidUrl = SUPABASE_URL && 
    !SUPABASE_URL.includes("YOUR_PROJECT_ID") && 
    SUPABASE_URL.startsWith("https://");
  const isValidKey = SUPABASE_ANON_KEY && 
    SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY" && 
    SUPABASE_ANON_KEY.length > 20;

  if (typeof window.supabase !== "undefined" && isValidUrl && isValidKey) {
    try {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storage: window.localStorage
        },
        realtime: {
          params: {
            eventsPerSecond: 10
          }
        }
      });
      isConfigured = true;
      console.log("⚡ Supabase Centralized Cloud Database & Realtime initialized successfully!");
    } catch (e) {
      console.error("Supabase initialization error:", e);
    }
  } else {
    console.info("ℹ️ Supabase credentials pending in js/supabase-config.js. Running in local simulation mode.");
  }

  window.foodieSupabase = {
    client,
    isConfigured: () => isConfigured && client !== null,
    url: SUPABASE_URL,
    anonKey: SUPABASE_ANON_KEY
  };
})();
