// Supabase bağlantı ayarları
const SUPABASE_URL = "https://ygyyybfchfnbaxfdihgh.supabase.co";
const SUPABASE_KEY = "sb_publishable_dbxiL5bhoSxyls277AHLmg_oxvwszUO";

export const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);