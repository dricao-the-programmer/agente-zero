// Agente Zero — DITADO POR VOZ (sem IA nossa, sem servidor, sem custo).
// Usa o reconhecimento de fala gratuito do próprio navegador
// (Web Speech API, pt-BR). Atenção: no Chrome o áudio vai pro serviço
// de voz do Google pra virar texto — precisa de internet e permissão
// de microfone. No iPhone/Safari o suporte é limitado ou inexistente;
// nesse caso o Zé avisa e a pessoa usa o microfone do teclado.
(function () {
  "use strict";

  // ---------- Parser de comandos do editor (regras, testável) ----------
  var NUMEROS = {
    zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4,
    cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11,
    doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15,
    dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20,
    trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60
  };

  function semAcento(s) {
    return String(s || "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[.,!?;:]+$/g, "").trim();
  }

  // "vinte e cinco" -> 25; "45" -> 45; "um minuto" -> 60; "meio minuto" -> 30
  function lerSegundos(texto) {
    var t = semAcento(texto);
    if (/meio minuto/.test(t)) return 30;
    var m = t.match(/(\d+)\s*(minutos?|segundos?|s\b)?/);
    if (m) {
      var n = parseInt(m[1], 10);
      return /minuto/.test(m[2] || "") ? n * 60 : n;
    }
    var palavras = t.split(/\s+/), total = 0, achou = false, minuto = false;
    palavras.forEach(function (p) {
      if (p === "minuto" || p === "minutos") minuto = true;
      else if (Object.prototype.hasOwnProperty.call(NUMEROS, p)) {
        total += NUMEROS[p]; achou = true;
      }
    });
    if (!achou) return null;
    return minuto ? total * 60 : total;
  }

  // Retorna { tipo, valor, editarDepois } — tipo: gancho | chamada |
  // inicio | fim | editar | desconhecido.
  function interpretarComando(fala) {
    var original = String(fala || "").trim();
    var t = semAcento(original);
    var editarDepois = false;
    // "... e edita" no fim: faz o comando e já dispara a edição.
    var fimEdita = t.match(/^(.*?)\s+e\s+(edita|editar|pode editar)$/);
    if (fimEdita && fimEdita[1]) { t = fimEdita[1]; editarDepois = true; }

    if (/^(edita|editar|pode editar|edita ai|manda editar)$/.test(t)) {
      return { tipo: "editar", valor: null, editarDepois: false };
    }
    var g = t.match(/^gancho[:\s]+(.+)$/);
    if (g) {
      // Mantém o texto como foi falado (com acento), só tira o "gancho".
      var textoGancho = original.replace(/^gancho[:\s]+/i, "")
        .replace(/\s+e\s+(edita|editar)$/i, "").trim();
      return { tipo: "gancho", valor: textoGancho, editarDepois: editarDepois };
    }
    var c = t.match(/^chamada( final)?[:\s]+(.+)$/);
    if (c) {
      var textoChamada = original.replace(/^chamada( final)?[:\s]+/i, "")
        .replace(/\s+e\s+(edita|editar)$/i, "").trim();
      return { tipo: "chamada", valor: textoChamada, editarDepois: editarDepois };
    }
    var corte = t.match(/^(corta|corte|recorta|recorte)\b.*?(\d+|zero|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte|trinta|quarenta|cinquenta|sessenta)\b.*?\b(ate|a)\b.*?(\d+|zero|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte|trinta|quarenta|cinquenta|sessenta)\b/);
    if (corte) {
      return {
        tipo: "corte",
        valor: { inicio: lerSegundos(corte[2]), fim: lerSegundos(corte[4]) },
        editarDepois: editarDepois
      };
    }
    var livre = t.match(/^(texto|titulo|legenda|escreve|coloca|poe)\b[:\s]+(.+)$/);
    if (livre) {
      var textoLivre = original.replace(/^(texto|título|titulo|legenda|escreve|coloca|põe|poe)[:\s]+/i, "")
        .replace(/\s+e\s+(edita|editar)$/i, "").trim();
      return { tipo: "gancho", valor: textoLivre, editarDepois: editarDepois };
    }
    if (/^(comeca|comece|inicio|inicia|iniciar)\b/.test(t)) {
      var ini = lerSegundos(t);
      if (ini !== null) return { tipo: "inicio", valor: ini, editarDepois: editarDepois };
    }
    if (/^(termina|termine|fim|acaba|acabe|vai ate|ate)\b/.test(t)) {
      var fim = lerSegundos(t);
      if (fim !== null) return { tipo: "fim", valor: fim, editarDepois: editarDepois };
    }
    // Vocabulário aberto: qualquer fala que não seja comando vira texto
    // do gancho, do jeito que a pessoa falou.
    return { tipo: "gancho", valor: original, editarDepois: editarDepois };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { interpretarComando: interpretarComando, lerSegundos: lerSegundos };
  }
  if (typeof document === "undefined") return;

  // ---------- Interface ----------
  var $ = function (id) { return document.getElementById(id); };
  var Reconhecimento = window.SpeechRecognition || window.webkitSpeechRecognition;
  var botoes = Array.prototype.slice.call(document.querySelectorAll("[data-ditado]"));
  if (!botoes.length) return;

  function toast(msg) {
    var el = $("toast"); if (!el) return;
    el.textContent = msg; el.classList.add("mostra");
    setTimeout(function () { el.classList.remove("mostra"); }, 3600);
  }
  function falar(msg) { var f = $("fala"); if (f) f.textContent = msg; }

  if (!Reconhecimento) {
    // Aviso claro + botões desligados (iPhone/Safari e navegadores sem suporte).
    botoes.forEach(function (b) {
      b.disabled = true;
      b.textContent = "🎤 Ditado indisponível aqui";
      b.title = "Este navegador não suporta ditado por voz";
    });
    var aviso = document.createElement("p");
    aviso.className = "dica aviso-ditado";
    aviso.textContent = "🎤 O ditado por voz não funciona neste navegador " +
      "(no iPhone/Safari o suporte é limitado). Usa o Chrome no Android " +
      "ou o microfone do teclado do aparelho.";
    botoes[0].parentNode.insertBefore(aviso, botoes[0]);
    return;
  }

  var ouvindo = null; // { rec, botao, rotulo }

  function parar() {
    if (!ouvindo) return;
    ouvindo.manual = true;
    try { ouvindo.rec.stop(); } catch (e) { /* já parou */ }
  }
  function encerrar() {
    if (!ouvindo) return;
    ouvindo.botao.classList.remove("ouvindo");
    ouvindo.botao.textContent = ouvindo.rotulo;
    ouvindo = null;
  }

  function preencher(campo, texto) {
    var atual = campo.value.trim();
    campo.value = atual ? atual + " " + texto : texto;
    campo.dispatchEvent(new Event("input", { bubbles: true }));
    campo.focus();
  }

  function executarComandoEditor(fala) {
    var cmd = interpretarComando(fala);
    if (cmd.tipo === "gancho") {
      $("edGancho").value = cmd.valor;
      $("edGancho").dispatchEvent(new Event("input", { bubbles: true }));
      toast("🎣 Gancho: " + cmd.valor);
    } else if (cmd.tipo === "chamada") {
      $("edCta").value = cmd.valor;
      $("edCta").dispatchEvent(new Event("input", { bubbles: true }));
      toast("📣 Chamada: " + cmd.valor);
    } else if (cmd.tipo === "inicio") {
      $("edInicio").value = cmd.valor;
      $("edInicio").dispatchEvent(new Event("input", { bubbles: true }));
      toast("✂️ Começa em " + cmd.valor + "s");
    } else if (cmd.tipo === "fim") {
      $("edFim").value = cmd.valor;
      $("edFim").dispatchEvent(new Event("input", { bubbles: true }));
      toast("✂️ Termina em " + cmd.valor + "s");
    } else if (cmd.tipo === "corte") {
      $("edInicio").value = cmd.valor.inicio;
      $("edFim").value = cmd.valor.fim;
      $("edInicio").dispatchEvent(new Event("input", { bubbles: true }));
      $("edFim").dispatchEvent(new Event("input", { bubbles: true }));
      toast("✂️ Corte de " + cmd.valor.inicio + "s até " + cmd.valor.fim + "s");
    } else if (cmd.tipo === "editar") {
      toast("🎬 Editando...");
      $("edEditar").click();
      return;
    }
    if (cmd.editarDepois) $("edEditar").click();
  }

  botoes.forEach(function (botao) {
    var rotulo = botao.textContent;
    botao.addEventListener("click", function () {
      if (ouvindo && ouvindo.botao === botao) { parar(); return; }
      if (ouvindo) parar();

      var rec = new Reconhecimento();
      rec.lang = "pt-BR";
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 3;

      var modo = botao.getAttribute("data-ditado"); // id do campo ou "comando-editor"
      var textoFinal = "";

      rec.onstart = function () {
        ouvindo = { rec: rec, botao: botao, rotulo: rotulo };
        botao.classList.add("ouvindo");
        botao.textContent = "🔴 Ouvindo... toca pra parar";
        falar(modo === "comando-editor"
          ? "Pode falar livre: o texto vai pro gancho. Comandos: chamada, corta de X até Y, edita."
          : "Pode falar livre que eu escrevo. Toca de novo pra parar.");
      };
      rec.onresult = function (ev) {
        var parcial = "";
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          if (ev.results[i].isFinal) textoFinal += ev.results[i][0].transcript + " ";
          else parcial += ev.results[i][0].transcript;
        }
        var ouvindoAgora = (textoFinal + parcial).trim();
        if (ouvindoAgora) falar("🎤 " + ouvindoAgora);
      };
      rec.onerror = function (ev) {
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          toast("🎤 Permissão de microfone negada. Libera nas configurações do navegador.");
        } else if (ev.error === "no-speech") {
          toast("Não ouvi nada 😬 Tenta de novo, mais perto do microfone.");
        } else if (ev.error === "network") {
          toast("🎤 O ditado precisa de internet neste navegador.");
        } else if (ev.error !== "aborted") {
          toast("🎤 Ditado falhou (" + ev.error + "). Tenta de novo.");
        }
      };
      rec.onend = function () {
        encerrar();
        var fala = textoFinal.trim();
        if (!fala) return;
        if (modo === "comando-editor") executarComandoEditor(fala);
        else {
          var campo = $(modo);
          if (campo) { preencher(campo, fala); toast("🎤 Escrevi: " + fala); }
        }
      };

      try { rec.start(); }
      catch (e) { toast("🎤 Não consegui abrir o microfone agora."); }
    });
  });
})();
