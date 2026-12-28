// Yeni Supabase bağlantı ayarları
const SUPABASE_URL = "https://obthpulovxlomvmfrqjj.supabase.co";
const SUPABASE_KEY = "sb_publishable_keuHJxqG-Ym-S6PK7v7Xlg_FGOb9Ulz";

export const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
