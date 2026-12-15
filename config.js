// ============================================================
// Configuração da sincronização (Supabase) — OPCIONAL
// ------------------------------------------------------------
// Deixe vazio para usar o Zero 100% neste aparelho (localStorage).
// Para sincronizar entre celulares, crie uma conta gratuita no
// Supabase (passo a passo no README.md) e cole aqui:
//   - supabaseUrl:      Project URL  (ex.: https://xxxx.supabase.co)
//   - supabaseAnonKey:  chave "anon public" do projeto
//
// A anon key é pública por design, MAS a segurança depende das
// regras (RLS) da tabela. Não libere escrita pública sem ler o
// aviso no README / supabase-schema.sql. Nunca cole aqui a
// chave "service_role": ela é secreta e nunca vai pro app.
// ============================================================
window.ZERO_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  tabela: "zero_state"
};
