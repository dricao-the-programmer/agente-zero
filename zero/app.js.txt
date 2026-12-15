// Agente Zero (PWA) — HTML/CSS/JS puro, sem IA, sem token, sem build.
// Dados no localStorage por perfil; sincronização opcional via sync.js.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  var PADROES = {
    dricao: {
      perfil: { canal: "Dricão e os Crias", arroba: "@game_jogosofc", assunto: "GTA e FIFA", cupom: "DRICAO10" },
      grade: [], ideias: [], salvos: [], checklist: {},
      metas: [
        { nome: "YouTube (inscritos)", atual: 520, objetivo: 1000 },
        { nome: "Twitch (seguidores)", atual: 562, objetivo: 1000 },
        { nome: "Kwai (seguidores)", atual: 962, objetivo: 1000 },
        { nome: "Facebook Página (seguidores)", atual: 0, objetivo: 500 },
        { nome: "Instagram (seguidores)", atual: 280, objetivo: 500 }
      ]
    },
    gisele: {
      perfil: { canal: "", arroba: "", assunto: "", cupom: "" },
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

  var perfilAtual = localStorage.getItem("zero:perfilAtual") || "gisele";
  if (!PADROES[perfilAtual]) perfilAtual = "gisele";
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
    var nome = estado.perfil.canal || (perfilAtual === "gisele" ? "criadora Gisele" : "Dricão");
    falar("E aí, " + nome + "! Sem IA, sem token. Eu monto, tu aprova.");
  }
  document.querySelectorAll(".perfil-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      perfilAtual = b.dataset.perfil;
      localStorage.setItem("zero:perfilAtual", perfilAtual);
      estado = carregar(perfilAtual);
      desenharTudo();
      toast(perfilAtual === "gisele" ? "Perfil da Gisele 💛" : "Perfil do Dricão 🔥");
    });
  });
  $("salvarPerfil").addEventListener("click", function () {
    estado.perfil = {
      canal: $("pCanal").value.trim(), arroba: $("pArroba").value.trim(),
      assunto: $("pAssunto").value.trim(), cupom: $("pCupom").value.trim()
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
    var legenda =
      "🕵️ Segue o " + arroba + " pra descobrir os segredos de " + assunto + "! 👇\n" +
      maiusc + "?! 😱" + (resumo ? " " + resumo.trim() : "") +
      "\nE aí, tu acredita? Comenta aí! 🎮\n" + hashtags(tema);
    if (estado.perfil.cupom) legenda += "\nCupom: " + estado.perfil.cupom;
    return { titulos: titulos, legenda: legenda };
  }
  $("gerarTitulo").addEventListener("click", function () {
    var tema = $("tema").value.trim();
    if (!tema) { toast("Escreve o tema primeiro 😉"); return; }
    var r = gerar(tema, $("resumo").value);
    var html = r.titulos.map(function (t, i) {
      return '<div class="resultado"><small>Título ' + (i + 1) + '</small>\n' + esc(t) +
        '\n<button data-copiar="' + esc(t) + '">Copiar título</button></div>';
    }).join("");
    html += '<div class="resultado"><small>Legenda (chamada de seguir na 1ª linha)</small>\n' + esc(r.legenda) +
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
  document.querySelectorAll(".menu button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".menu button").forEach(function (x) { x.classList.toggle("ativo", x === b); });
      document.querySelectorAll(".tela").forEach(function (t) {
        t.classList.toggle("ativa", t.id === "tela-" + b.dataset.tela);
      });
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
    desenharPerfil(); desenharGrade(); desenharMetas();
    desenharIdeias(); desenharSalvos(); desenharChecklist();
    if (window.ZeroSync && ZeroSync.configurado()) $("syncStatus").textContent = "Sincronização ligada ☁️";
  }
  desenharTudo();
})();
