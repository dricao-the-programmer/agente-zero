// Camada de sincronização do Agente Zero.
// Hoje: localStorage (sempre). Se config.js tiver URL + anon key do
// Supabase, tenta enviar/baixar o estado via REST (PostgREST), sem
// biblioteca externa. Sem config, nada sai do aparelho.
(function () {
  var cfg = window.ZERO_CONFIG || {};
  function configurado() {
    return Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey);
  }
  function cabecalhos(extra) {
    var h = {
      apikey: cfg.supabaseAnonKey,
      Authorization: "Bearer " + cfg.supabaseAnonKey,
      "Content-Type": "application/json"
    };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function endpoint() {
    return cfg.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + (cfg.tabela || "zero_state");
  }
  // Envia o estado de um perfil (upsert por id = nome do perfil).
  function enviar(perfil, estado) {
    if (!configurado()) return Promise.resolve({ ok: false, motivo: "sem-config" });
    return fetch(endpoint(), {
      method: "POST",
      headers: cabecalhos({ Prefer: "resolution=merge-duplicates" }),
      body: JSON.stringify([{
        id: perfil,
        profile: perfil,
        data: estado,
        updated_at: new Date().toISOString()
      }])
    }).then(function (r) {
      return { ok: r.ok, status: r.status };
    }).catch(function (e) {
      return { ok: false, motivo: String(e) };
    });
  }
  // Baixa o estado de um perfil. Retorna null se não houver nada.
  function baixar(perfil) {
    if (!configurado()) return Promise.resolve(null);
    var url = endpoint() + "?id=eq." + encodeURIComponent(perfil) + "&select=data,updated_at";
    return fetch(url, { headers: cabecalhos() })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (linhas) { return linhas && linhas[0] ? linhas[0] : null; })
      .catch(function () { return null; });
  }
  window.ZeroSync = { configurado: configurado, enviar: enviar, baixar: baixar };
})();
