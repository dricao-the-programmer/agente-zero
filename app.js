// Agente Zero (PWA) — HTML/CSS/JS puro, sem IA, sem token, sem build.
// Dados no localStorage por perfil; sincronização opcional via sync.js.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  var PADROES = {
    meucanal: {
      perfil: { canal: "", arroba: "", assunto: "", cupom: "", live: "", links: "" },
      contas: { youtube: "", twitch: "", tiktok: "" }, ultimaConferencia: null,
      grade: [], ideias: [], salvos: [], checklist: {}, metas: []
    }
  };
  var CHECKLIST = [
    "Notebook no cabo de rede",
    "OBS + Remote Play abertos (só eles)",
    "720p30 a ~2.500 Kbps conferido",
    "Headset no notebook, microfone testado",
    "Webcam enquadrada",
    "Título da live com a meta (1.000 seg = sorteio RedBug)",
    "Anúncio RedBug/LivePix pronto pro chat",
    "Timers e comandos (!pix, !redbug, !comandos) ativos",
    "Água do lado e celular no silencioso"
  ];

  var perfilAtual = localStorage.getItem("zero:perfilAtual") || "meucanal";
  if (!PADROES[perfilAtual]) perfilAtual = "meucanal";
  var estado = carregar(perfilAtual);

  function chave(p) { return "zero:" + p; }
  function carregar(p) {
    try {
      var bruto = localStorage.getItem(chave(p));
      if (bruto) {
        var dados = JSON.parse(bruto);
        var base = JSON.parse(JSON.stringify(PADROES[p]));
        for (var k in base) if (dados[k] === undefined) dados[k] = base[k];
        return dados;
      }
    } catch (e) { /* dado corrompido: volta ao padrão */ }
    return JSON.parse(JSON.stringify(PADROES[p]));
  }
  var timerSync = null;
  function salvar() {
    localStorage.setItem(chave(perfilAtual), JSON.stringify(estado));
    if (window.ZeroSync && ZeroSync.configurado()) {
      $("syncStatus").textContent = "Sincronizando...";
      clearTimeout(timerSync);
      timerSync = setTimeout(function () {
        ZeroSync.enviar(perfilAtual, estado).then(function (r) {
          $("syncStatus").textContent = r.ok ? "Sincronizado ☁️" : "Sem sincronizar (salvo aqui)";
        });
      }, 800);
    } else {
      $("syncStatus").textContent = "Salvando neste celular";
    }
  }
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("mostra");
    setTimeout(function () { t.classList.remove("mostra"); }, 2400);
  }
  function falar(msg) { $("fala").textContent = msg; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function copiar(texto) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(function () { toast("Copiado! 📋"); });
    } else {
      var ta = document.createElement("textarea");
      ta.value = texto; document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); ta.remove(); toast("Copiado! 📋");
    }
  }

  // ---------- Perfil ----------
  function desenharPerfil() {
    document.querySelectorAll(".perfil-btn").forEach(function (b) {
      b.classList.toggle("ativo", b.dataset.perfil === perfilAtual);
    });
    $("pCanal").value = estado.perfil.canal || "";
    $("pArroba").value = estado.perfil.arroba || "";
    $("pAssunto").value = estado.perfil.assunto || "";
    $("pCupom").value = estado.perfil.cupom || "";
    $("pLive").value = estado.perfil.live || "";
    $("pLinks").value = estado.perfil.links || "";
    var nome = estado.perfil.canal || "criador";
    falar("E aí, " + nome + "! Sem IA, sem token. Eu monto, tu aprova.");
  }
  document.querySelectorAll(".perfil-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      perfilAtual = b.dataset.perfil;
      localStorage.setItem("zero:perfilAtual", perfilAtual);
      estado = carregar(perfilAtual);
      desenharTudo();
      toast(perfilAtual === "meucanal" ? "Meu canal 🔥" : "Meu canal 🔥");
    });
  });
  $("salvarPerfil").addEventListener("click", function () {
    estado.perfil = {
      canal: $("pCanal").value.trim(), arroba: $("pArroba").value.trim(),
      assunto: $("pAssunto").value.trim(), cupom: $("pCupom").value.trim(),
      live: $("pLive").value.trim(), links: $("pLinks").value.trim()
    };
    salvar(); desenharPerfil(); toast("Perfil salvo!");
  });

  // ---------- Título + legenda ----------
  function hashtags(tema) {
    var base = ["#CuriosidadesGamer"];
    var t = tema.toLowerCase();
    if (t.indexOf("gta") >= 0) base.push("#gta", "#gta6", "#rockstar");
    if (t.indexOf("fifa") >= 0 || t.indexOf("fc ") >= 0 || t.indexOf("futebol") >= 0) base.push("#fifa", "#futebol");
    if (estado.perfil.canal) base.push("#" + estado.perfil.canal.toLowerCase().replace(/[^a-z0-9]/g, ""));
    return base.join(" ");
  }
  function gerar(tema, resumo) {
    var T = tema.trim().replace(/\.*$/, "");
    var maiusc = T.toUpperCase();
    var titulos = [
      maiusc + "?! 😱",
      "PROIBIDO? " + T + "...",
      "O SEGREDO: " + T + " (ninguém te contou!)"
    ];
    var arroba = estado.perfil.arroba || "o perfil";
    var assunto = estado.perfil.assunto || "games";
    // Legenda COMPLETA sempre (regra aprendida em 15/12/2026, nada de
    // "legendinha xoxa"): chamada de seguir, título, aviso da live com
    // horário, links dos canais, cupom e hashtags. Live/links vêm do perfil.
    var legenda =
      "🕵️ Segue o " + arroba + " pra descobrir os segredos de " + assunto + "! 👇\n" +
      maiusc + "?! 😱" + (resumo ? " " + resumo.trim() : "") +
      "\nE aí, tu acredita? Comenta aí! 🎮";
    if (estado.perfil.live) {
      legenda += "\n🔴 Live todo dia às " + estado.perfil.live +
        (estado.perfil.canal ? " — " + estado.perfil.canal : "") + " 🔥";
    }
    if (estado.perfil.links) legenda += "\n" + estado.perfil.links;
    if (estado.perfil.cupom) legenda += "\nCupom: " + estado.perfil.cupom;
    legenda += "\n" + hashtags(tema);
    return { titulos: titulos, legenda: legenda };
  }
  $("gerarTitulo").addEventListener("click", function () {
    var tema = $("tema").value.trim();
    if (!tema) { toast("Escreve o tema primeiro 😉"); return; }
    var r = gerar(tema, $("resumo").value);
    // Guarda a última criação pro editor acompanhar o vídeo no compartilhar.
    try {
      localStorage.setItem("zero:ultimaCriacao", JSON.stringify({
        titulo: r.titulos[0], legenda: r.legenda
      }));
    } catch (e) { /* sem armazenamento: o editor usa gancho/chamada */ }
    var html = r.titulos.map(function (t, i) {
      return '<div class="resultado"><small>Título ' + (i + 1) + '</small>\n' + esc(t) +
        '\n<button data-copiar="' + esc(t) + '">Copiar título</button></div>';
    }).join("");
    var faltaPerfil = (!estado.perfil.live || !estado.perfil.links)
      ? '<p class="dica">⚠️ Pra legenda sair completa, preenche "Horário da live" e "Links dos canais" no perfil lá em cima e salva.</p>' : "";
    html += faltaPerfil + '<div class="resultado"><small>Legenda completa (seguir, live, links, hashtags)</small>\n' + esc(r.legenda) +
      '\n<button id="copiarLegenda">Copiar legenda</button>' +
      '<button id="salvarCriacao">Salvar nos textos</button></div>';
    $("resultadoTitulo").innerHTML = html;
    $("resultadoTitulo").querySelectorAll("[data-copiar]").forEach(function (b) {
      b.addEventListener("click", function () { copiar(b.dataset.copiar); });
    });
    $("copiarLegenda").addEventListener("click", function () { copiar(r.legenda); });
    $("salvarCriacao").addEventListener("click", function () {
      estado.salvos.unshift({ quando: new Date().toLocaleString("pt-BR"), texto: r.titulos[0] + "\n\n" + r.legenda });
      salvar(); desenharSalvos(); toast("Guardado nos textos salvos 💾");
    });
    falar("Montei 3 títulos e a legenda. Escolhe o que fisga mais!");
  });

  // ---------- Grade ----------
  function desenharGrade() {
    $("listaGrade").innerHTML = estado.grade.length
      ? estado.grade.map(function (g, i) {
          return "<li><button class='apagar' data-grade='" + i + "'>✕</button><small>" +
            esc(g.dia) + " · " + esc(g.hora) + "</small>" + esc(g.titulo) + "</li>";
        }).join("")
      : "<li>Nenhum post na grade ainda. Monta a padrão aí em cima 👆</li>";
    $("listaGrade").querySelectorAll("[data-grade]").forEach(function (b) {
      b.addEventListener("click", function () {
        estado.grade.splice(Number(b.dataset.grade), 1); salvar(); desenharGrade();
      });
    });
  }
  $("montarGrade").addEventListener("click", function () {
    var dias = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
    var hoje = new Date(); estado.grade = [];
    for (var d = 0; d < 7; d++) {
      var data = new Date(hoje); data.setDate(hoje.getDate() + d);
      var rotulo = dias[data.getDay()] + " " + data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      estado.grade.push({ dia: rotulo, hora: "12:00", titulo: "Corte da live" });
      estado.grade.push({ dia: rotulo, hora: "15:30", titulo: "Curiosidade gamer" });
      estado.grade.push({ dia: rotulo, hora: "21:00", titulo: "Corte da live" });
    }
    salvar(); desenharGrade(); toast("Grade da semana montada 🗓️");
  });
  $("addGrade").addEventListener("click", function () {
    var titulo = $("gTitulo").value.trim();
    if (!titulo) { toast("Escreve o que sai 😉"); return; }
    estado.grade.push({ dia: $("gDia").value.trim() || "hoje", hora: $("gHora").value || "12:00", titulo: titulo });
    $("gTitulo").value = ""; salvar(); desenharGrade();
  });

  // ---------- Metas ----------
  function desenharMetas() {
    $("listaMetas").innerHTML = estado.metas.length
      ? estado.metas.map(function (m, i) {
          var pct = m.objetivo > 0 ? Math.min(100, Math.round(m.atual / m.objetivo * 100)) : 0;
          var falta = Math.max(0, m.objetivo - m.atual);
          return "<div class='meta'><button class='apagar' data-meta='" + i + "'>✕</button>" +
            "<strong>" + esc(m.nome) + "</strong> — " + m.atual + " / " + m.objetivo +
            " (" + pct + "%)" + (falta ? " · faltam " + falta : " · META BATIDA 🎉") +
            "<div class='barra'><i style='width:" + pct + "%'></i></div>" +
            "<button data-mais='" + i + "'>+1</button><button data-mais10='" + i + "'>+10</button></div>";
        }).join("")
      : "<p class='dica'>Nenhuma meta ainda. Adiciona a primeira aqui embaixo 👇</p>";
    function ligar(attr, fn) {
      $("listaMetas").querySelectorAll("[" + attr + "]").forEach(function (b) {
        b.addEventListener("click", function () { fn(Number(b.getAttribute(attr))); });
      });
    }
    ligar("data-meta", function (i) { estado.metas.splice(i, 1); salvar(); desenharMetas(); });
    ligar("data-mais", function (i) { estado.metas[i].atual += 1; salvar(); desenharMetas(); });
    ligar("data-mais10", function (i) { estado.metas[i].atual += 10; salvar(); desenharMetas(); });
  }
  $("addMeta").addEventListener("click", function () {
    var nome = $("mNome").value.trim();
    if (!nome) { toast("Dá um nome pra meta 😉"); return; }
    estado.metas.push({ nome: nome, atual: Number($("mAtual").value) || 0, objetivo: Number($("mObjetivo").value) || 1 });
    $("mNome").value = ""; salvar(); desenharMetas();
  });

  // ---------- Conferir números públicos (sem login, sem chave) ----------
  function desenharContas() {
    if (!estado.contas) estado.contas = { youtube: "", twitch: "", tiktok: "" };
    $("cYoutube").value = estado.contas.youtube || estado.perfil.arroba || "";
    $("cTwitch").value = estado.contas.twitch || "";
    $("cTiktok").value = estado.contas.tiktok || estado.perfil.arroba || "";
    if (estado.ultimaConferencia) {
      $("resultadoConferencia").innerHTML =
        "<div class='resultado'><small>Última conferência: " + esc(estado.ultimaConferencia.quando) + "</small>\n" +
        estado.ultimaConferencia.linhas.map(esc).join("\n") + "</div>";
    }
  }
  function limparHandle(v) {
    return String(v || "").trim().replace(/^https?:\/\/[^/]+\//i, "").replace(/^@/, "").split(/[/?#]/)[0];
  }
  function buscarTexto(url, ms) {
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 15000) : null;
    return fetch(url, ctrl ? { signal: ctrl.signal } : undefined).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    }).catch(function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  // Proxies públicos gratuitos (só URLs públicas, sem senha/token).
  function viaProxies(url) {
    var proxies = [
      "https://api.allorigins.win/raw?url=" + encodeURIComponent(url),
      "https://api.codetabs.com/v1/proxy?quest=" + encodeURIComponent(url),
      "https://corsproxy.io/?url=" + encodeURIComponent(url)
    ];
    var i = 0;
    function tentar() {
      if (i >= proxies.length) return Promise.reject(new Error("fontes públicas não responderam"));
      return buscarTexto(proxies[i++], 15000).then(function (t) {
        if (!t || t.length < 20) throw new Error("resposta vazia");
        return t;
      }).catch(function () { return tentar(); });
    }
    return tentar();
  }
  function numeroPublico(texto) {
    // "520", "1,2 mil", "1.2K", "3,4 mi", "2M" -> número
    var m = String(texto).replace(/\s/g, "").match(/([\d.,]+)(mil|mi|k|m)?/i);
    if (!m) return null;
    var n = parseFloat(m[1].replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
    if (isNaN(n)) return null;
    var suf = (m[2] || "").toLowerCase();
    if (suf === "mil" || suf === "k") n *= 1000;
    if (suf === "mi" || suf === "m") n *= 1000000;
    return Math.round(n);
  }
  function conferirYoutube(valor) {
    var v = String(valor || "").trim();
    if (!v) return Promise.reject(new Error("preenche o @ ou ID do YouTube"));
    var url = /^UC[\w-]{20,}$/.test(v)
      ? "https://www.youtube.com/channel/" + v
      : "https://www.youtube.com/@" + limparHandle(v);
    return viaProxies(url).then(function (html) {
      var m = html.match(/"subscriberCountText":\{"simpleText":"([^"]+)"/) ||
              html.match(/([\d.,]+\s*(?:mil|mi|K|M)?)\s*(?:inscritos|subscribers)/i);
      var n = m ? numeroPublico(m[1]) : null;
      if (n == null) throw new Error("não achei os inscritos na página pública");
      return n;
    });
  }
  function conferirTwitch(valor) {
    var canal = limparHandle(valor).toLowerCase();
    if (!canal) return Promise.reject(new Error("preenche o canal da Twitch"));
    var url = "https://decapi.me/twitch/followcount/" + encodeURIComponent(canal);
    return buscarTexto(url, 12000).catch(function () { return viaProxies(url); }).then(function (t) {
      var n = parseInt(String(t).replace(/[^\d]/g, ""), 10);
      if (isNaN(n)) throw new Error("resposta inesperada da fonte pública");
      return n;
    });
  }
  function conferirTiktok(valor) {
    var handle = limparHandle(valor);
    if (!handle) return Promise.reject(new Error("preenche o @ do TikTok"));
    return viaProxies("https://www.tiktok.com/@" + encodeURIComponent(handle)).then(function (html) {
      var m = html.match(/"followerCount":(\d+)/);
      if (!m) throw new Error("TikTok não mostrou os seguidores (pode ter pedido verificação)");
      return parseInt(m[1], 10);
    });
  }
  function atualizarMeta(chave, rotulo, numero) {
    var alvo = null;
    estado.metas.forEach(function (m) {
      var nome = m.nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      if (!alvo && nome.indexOf(chave) >= 0) alvo = m;
    });
    if (!alvo) { alvo = { nome: rotulo, atual: 0, objetivo: 1000 }; estado.metas.push(alvo); }
    // Trava de sanidade: salto absurdo não sobrescreve o número guardado.
    if (alvo.atual >= 100 && (numero < alvo.atual * 0.5 || numero > alvo.atual * 3 + 1000)) {
      return "⚠️ " + rotulo + ": veio " + numero + ", muito diferente dos " + alvo.atual +
        " guardados — não atualizei, confere o @/canal.";
    }
    alvo.atual = numero;
    return "✅ " + rotulo + ": " + numero;
  }
  $("conferirNumeros").addEventListener("click", function () {
    estado.contas = {
      youtube: $("cYoutube").value.trim(),
      twitch: $("cTwitch").value.trim(),
      tiktok: $("cTiktok").value.trim()
    };
    salvar();
    var btn = $("conferirNumeros");
    btn.disabled = true; btn.textContent = "🔎 Conferindo...";
    $("resultadoConferencia").innerHTML = "<p class='dica'>Buscando nas páginas públicas, sem login...</p>";
    var tarefas = [
      { chave: "youtube", rotulo: "YouTube inscritos", fn: function () { return conferirYoutube(estado.contas.youtube); } },
      { chave: "twitch", rotulo: "Twitch seguidores", fn: function () { return conferirTwitch(estado.contas.twitch); } },
      { chave: "tiktok", rotulo: "TikTok seguidores", fn: function () { return conferirTiktok(estado.contas.tiktok); } }
    ];
    Promise.all(tarefas.map(function (t) {
      return t.fn().then(function (n) { return atualizarMeta(t.chave, t.rotulo, n); })
        .catch(function (e) { return "❌ " + t.rotulo + ": " + (e && e.message ? e.message : "falhou agora, tenta de novo"); });
    })).then(function (linhas) {
      linhas.push("📸 Instagram e Facebook: manual, por print (pedem login).");
      var quando = new Date().toLocaleString("pt-BR");
      estado.ultimaConferencia = { quando: quando, linhas: linhas };
      salvar(); desenharMetas();
      $("resultadoConferencia").innerHTML =
        "<div class='resultado'><small>Conferido em " + esc(quando) + "</small>\n" +
        linhas.map(esc).join("\n") + "</div>";
      btn.disabled = false; btn.textContent = "🔎 Conferir números agora";
      falar("Números conferidos e metas atualizadas!");
    });
  });

  // ---------- Ideias e salvos ----------
  function desenharIdeias() {
    $("listaIdeias").innerHTML = estado.ideias.length
      ? estado.ideias.map(function (id, i) {
          return "<li><button class='apagar' data-ideia='" + i + "'>✕</button><small>" + esc(id.quando) + "</small>" + esc(id.texto) + "</li>";
        }).join("")
      : "<li>Caixinha vazia. Joga a primeira ideia 💡</li>";
    $("listaIdeias").querySelectorAll("[data-ideia]").forEach(function (b) {
      b.addEventListener("click", function () {
        estado.ideias.splice(Number(b.dataset.ideia), 1); salvar(); desenharIdeias();
      });
    });
  }
  $("addIdeia").addEventListener("click", function () {
    var texto = $("ideiaTexto").value.trim();
    if (!texto) { toast("Escreve a ideia 😉"); return; }
    estado.ideias.unshift({ quando: new Date().toLocaleString("pt-BR"), texto: texto });
    $("ideiaTexto").value = ""; salvar(); desenharIdeias(); toast("Ideia guardada 💡");
  });
  function desenharSalvos() {
    $("listaSalvos").innerHTML = estado.salvos.length
      ? estado.salvos.map(function (s, i) {
          return "<li><button class='apagar' data-salvo='" + i + "'>✕</button><small>" + esc(s.quando) +
            "</small>" + esc(s.texto) + "\n<button data-copiar-salvo='" + i + "'>Copiar</button></li>";
        }).join("")
      : "<li>Nada salvo ainda. Gera um título e salva aqui 💾</li>";
    $("listaSalvos").querySelectorAll("[data-salvo]").forEach(function (b) {
      b.addEventListener("click", function () {
        estado.salvos.splice(Number(b.dataset.salvo), 1); salvar(); desenharSalvos();
      });
    });
    $("listaSalvos").querySelectorAll("[data-copiar-salvo]").forEach(function (b) {
      b.addEventListener("click", function () { copiar(estado.salvos[Number(b.dataset.copiarSalvo)].texto); });
    });
  }

  // ---------- Checklist ----------
  function desenharChecklist() {
    $("listaChecklist").innerHTML = CHECKLIST.map(function (item, i) {
      var marcado = estado.checklist[i] ? " checked" : "";
      return "<li><label><input type='checkbox' data-check='" + i + "'" + marcado + "><span>" + esc(item) + "</span></label></li>";
    }).join("");
    $("listaChecklist").querySelectorAll("[data-check]").forEach(function (c) {
      c.addEventListener("change", function () {
        estado.checklist[c.dataset.check] = c.checked; salvar();
        var feitos = CHECKLIST.filter(function (_, i) { return estado.checklist[i]; }).length;
        if (feitos === CHECKLIST.length) toast("Tudo pronto. Boa live! 🔴");
      });
    });
  }
  $("resetChecklist").addEventListener("click", function () {
    estado.checklist = {}; salvar(); desenharChecklist();
  });

  // ---------- Sync / exportar / importar ----------
  $("btnSync").addEventListener("click", function () {
    if (!window.ZeroSync || !ZeroSync.configurado()) {
      toast("Supabase ainda não configurado (ver README)");
      return;
    }
    ZeroSync.enviar(perfilAtual, estado).then(function (r) {
      toast(r.ok ? "Sincronizado ☁️" : "Falhou a sincronização (" + (r.status || r.motivo) + ")");
    });
  });
  $("btnExportar").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify({ perfil: perfilAtual, estado: estado }, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "agente-zero-" + perfilAtual + ".json";
    a.click(); URL.revokeObjectURL(a.href);
  });
  $("inputImportar").addEventListener("change", function (ev) {
    var arquivo = ev.target.files[0]; if (!arquivo) return;
    arquivo.text().then(function (texto) {
      try {
        var dados = JSON.parse(texto);
        estado = dados.estado || dados;
        salvar(); desenharTudo(); toast("Dados importados ✅");
      } catch (e) { toast("Arquivo inválido 😬"); }
    });
  });

  // ---------- Navegação ----------
  var FALAS_TELA = {
    titulo: "Título e legenda: me dá o tema que eu monto.",
    editor: "Editor: escolhe o vídeo que eu corto aqui no aparelho.",
    criador: "Pacote criador: ideias, roteiro e calendário sem IA.",
    vendedor: "Pacote vendedor: mensagem pronta, tu aprova e manda.",
    lojinha: "Pacote lojinha: post, legenda e calendário da tua loja.",
    grade: "Grade da semana: o que sai em cada horário.",
    metas: "Metas: confiro os números públicos pra ti.",
    ideias: "Caixinha de ideias: joga aqui antes de esquecer.",
    checklist: "Checklist pré-live: confere antes de abrir.",
    sugestoes: "Caixa de sugestões: conta o que dá pra melhorar em mim."
  };
  document.querySelectorAll(".menu button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".menu button").forEach(function (x) { x.classList.toggle("ativo", x === b); });
      document.querySelectorAll(".tela").forEach(function (t) {
        t.classList.toggle("ativa", t.id === "tela-" + b.dataset.tela);
      });
      if (FALAS_TELA[b.dataset.tela]) falar(FALAS_TELA[b.dataset.tela]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // ---------- Online/offline + instalação + service worker ----------
  function net() { $("netStatus").textContent = navigator.onLine ? "online" : "offline (funciona igual)"; }
  window.addEventListener("online", net); window.addEventListener("offline", net); net();

  var promptInstalar = null;
  window.addEventListener("beforeinstallprompt", function (ev) {
    ev.preventDefault(); promptInstalar = ev; $("btnInstalar").hidden = false;
  });
  $("btnInstalar").addEventListener("click", function () {
    if (!promptInstalar) return;
    promptInstalar.prompt();
    promptInstalar.userChoice.then(function () { promptInstalar = null; $("btnInstalar").hidden = true; });
  });
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () { /* sem SW, app segue normal */ });
    });
  }

  function desenharTudo() {
    desenharPerfil(); desenharGrade(); desenharMetas(); desenharContas();
    desenharIdeias(); desenharSalvos(); desenharChecklist();
    if (window.ZeroSync && ZeroSync.configurado()) $("syncStatus").textContent = "Sincronização ligada ☁️";
  }
  desenharTudo();
})();
