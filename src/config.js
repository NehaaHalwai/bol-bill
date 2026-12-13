// API base URL. Empty = same server as the page (web). The Android build replaces __API_URL__ with your server address.
window.BB_API = "__API_URL__".startsWith("__") ? "" : "__API_URL__";
// Public client configuration is injected into the generated www/ copy at build time.
window.BB_SUPABASE_URL = "__SUPABASE_URL__".startsWith("__") ? "" : "__SUPABASE_URL__";
window.BB_SUPABASE_ANON_KEY = "__SUPABASE_ANON_KEY__".startsWith("__") ? "" : "__SUPABASE_ANON_KEY__";
window.BB_APK_URL = "__APK_URL__".startsWith("__") ? "" : "__APK_URL__";
window.BB_SB = { url: window.BB_SUPABASE_URL, key: window.BB_SUPABASE_ANON_KEY };
