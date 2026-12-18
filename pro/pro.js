// Agente Zero PRO — editor de computador (sem IA, sem servidor, sem custo).
// Mesmo motor da versão leve: ffmpeg.wasm no navegador, vídeo nunca sai
// do aparelho. Diferença: tela grande, linha do tempo, modelos, presets
// por plataforma, zoom, áudio/música com ducking e capa de frame.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  // Motor 0.12 SINGLE-THREAD (GitHub Pages não manda COOP/COEP).
  var CDN = "https://cdn.jsdelivr.net/npm";
  var FFMPEG_JS = CDN + "/@ffmpeg/ffmpeg@0.12.15/dist/umd/ffmpeg.js";
  var FFMPEG_WORKER = CDN + "/@ffmpeg/ffmpeg@0.12.15/dist/umd/814.ffmpeg.js";
  var CORE_JS = CDN + "/@ffmpeg/core@0.12.10/dist/umd/ffmpeg-core.js";
  var CORE_WASM = CDN + "/@ffmpeg/core@0.12.10/dist/umd/ffmpeg-core.wasm";

  var PRESETS = {
    vertical: { w: 720, h: 1280 },
    horizontal: { w: 1280, h: 720 },
    quadrado: { w: 1080, h: 1080 }
  };
  var MODELOS = {
    curiosidade: { preset: "vertical", estilo: "espelho", legenda: "classica", zoom: 1,
      gancho: "TU SABIA DISSO?!", cta: "Segue pra mais curiosidades!",
      info: "🔍 Curiosidade: 9:16 com fundo espelho e legenda clássica. Gancho forte nos 3 primeiros segundos." },
    gol: { preset: "vertical", estilo: "preenchido", legenda: "amarela", zoom: 1.15,
      gancho: "QUE GOLAÇO!", cta: "Segue pra ver o próximo jogo!",
      info: "⚽ Gol/Modo Carreira: 9:16 preenchendo a tela, zoom leve no lance e legenda amarela." },
    lojinha: { preset: "vertical", estilo: "espelho", legenda: "minimalista", zoom: 1,
      gancho: "OFERTA DE HOJE", cta: "Chama no WhatsApp!",
      info: "🛍️ Lojinha: 9:16 com fundo espelho, legenda limpa e chamada pra comprar. Bota o preço no gancho." }
  };

  var arquivo = null, duracao = 0, ffmpeg = null, exportando = false;
  var videoPronto = null, pararEm = null;

  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("mostra");
    setTimeout(function () { t.classList.remove("mostra"); }, 3200);
  }
  function fmt(s) {
    s = Math.max(0, Math.round(s || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  function progresso(pct, texto) {
    $("progressoWrap").hidden = false;
    $("progresso").style.width = Math.min(100, Math.max(0, pct)) + "%";
    if (texto) $("status").textContent = texto;
  }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(id) { return Number($(id).value) || 0; }

  // ---------- Importar (escolher ou arrastar) ----------
  function carregarVideo(file) {
    if (!file) return;
    arquivo = file; videoPronto = null; pararEm = null;
    $("resultado").innerHTML = ""; $("capaResultado").innerHTML = "";
    var video = $("preview");
    video.src = URL.createObjectURL(file); video.hidden = false;
    video.onloadedmetadata = function () {
      duracao = video.duration || 0;
      $("ini").value = 0;
      $("fim").value = Math.round(Math.min(duracao, 45) * 10) / 10;
      $("linhaTempo").hidden = false;
      $("info").textContent = file.name + " · " + fmt(duracao) + " · " +
        (file.size / 1048576).toFixed(1) + " MB · " + video.videoWidth + "×" + video.videoHeight;
      sincronizar();
      toast("Vídeo na mão 🎬 Marca o trecho na linha do tempo.");
    };
  }
  $("arquivo").addEventListener("change", function (ev) { carregarVideo(ev.target.files[0]); });
  ["dragover", "dragenter"].forEach(function (e) {
    $("drop").addEventListener(e, function (ev) { ev.preventDefault(); $("drop").classList.add("sobre"); });
  });
  ["dragleave", "drop"].forEach(function (e) {
    $("drop").addEventListener(e, function (ev) { ev.preventDefault(); $("drop").classList.remove("sobre"); });
  });
  $("drop").addEventListener("drop", function (ev) {
    var f = ev.dataTransfer.files && ev.dataTransfer.files[0];
    if (f && /^video\//.test(f.type)) carregarVideo(f);
    else toast("Isso não parece vídeo 😬");
  });

  // ---------- Linha do tempo ----------
  function sincronizar() {
    var ini = Math.max(0, num("ini")), fim = Math.max(ini, num("fim"));
    if (duracao) {
      $("iniRange").value = ini / duracao * 100;
      $("fimRange").value = fim / duracao * 100;
      $("selecao").style.left = (ini / duracao * 100) + "%";
      $("selecao").style.width = Math.max(0, (fim - ini) / duracao * 100) + "%";
    }
    $("tTotal").textContent = fmt(duracao);
    $("tCorte").textContent = "corte " + fmt(fim - ini);
    dicas();
  }
  $("iniRange").addEventListener("input", function () {
    if (!duracao) return;
    $("ini").value = Math.round(num("iniRange") / 100 * duracao * 10) / 10; sincronizar();
  });
  $("fimRange").addEventListener("input", function () {
    if (!duracao) return;
    $("fim").value = Math.round(num("fimRange") / 100 * duracao * 10) / 10; sincronizar();
  });
  ["ini", "fim", "gancho", "cta"].forEach(function (id) {
    $(id).addEventListener("input", sincronizar);
  });
  $("marcarIni").addEventListener("click", function () {
    $("ini").value = Math.round($("preview").currentTime * 10) / 10; sincronizar();
  });
  $("marcarFim").addEventListener("click", function () {
    $("fim").value = Math.round($("preview").currentTime * 10) / 10; sincronizar();
  });
  $("verTrecho").addEventListener("click", function () {
    var v = $("preview");
    if (!arquivo) { toast("Importa um vídeo primeiro 🎬"); return; }
    v.currentTime = num("ini"); pararEm = num("fim"); v.play();
  });
  $("preview").addEventListener("timeupdate", function () {
    var v = $("preview");
    $("tAtual").textContent = fmt(v.currentTime);
    if (duracao) $("agulha").style.left = (v.currentTime / duracao * 100) + "%";
    if (pararEm !== null && v.currentTime >= pararEm) { v.pause(); pararEm = null; }
  });

  // Atalhos (fora de campos de texto)
  document.addEventListener("keydown", function (ev) {
    var tag = (ev.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    var v = $("preview");
    if (ev.code === "Space") { ev.preventDefault(); v.paused ? v.play() : v.pause(); }
    else if (ev.key === "ArrowRight") v.currentTime += 1;
    else if (ev.key === "ArrowLeft") v.currentTime -= 1;
    else if (ev.key.toLowerCase() === "i") $("marcarIni").click();
    else if (ev.key.toLowerCase() === "o") $("marcarFim").click();
  });

  // ---------- Modelos prontos ----------
  document.querySelectorAll("[data-modelo]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var m = MODELOS[btn.dataset.modelo];
      document.querySelectorAll("[data-modelo]").forEach(function (b) { b.classList.remove("ativo"); });
      btn.classList.add("ativo");
      $("preset").value = m.preset; $("estilo").value = m.estilo;
      $("legendaEstilo").value = m.legenda; $("zoom").value = m.zoom;
      if (!$("gancho").value.trim()) $("gancho").value = m.gancho;
      if (!$("cta").value.trim()) $("cta").value = m.cta;
      $("modeloInfo").textContent = m.info;
      atualizarRotulos(); sincronizar();
    });
  });

  // ---------- Rótulos dos controles ----------
  function atualizarRotulos() {
    $("zoomValor").textContent = num("zoom").toFixed(2).replace(".", ",").replace(/0$/, "") + "×";
    $("volValor").textContent = Math.round(num("volume") * 100) + "%";
    $("musValor").textContent = Math.round(num("musVolume") * 100) + "%";
  }
  ["zoom", "volume", "musVolume"].forEach(function (id) {
    $(id).addEventListener("input", atualizarRotulos);
  });
  atualizarRotulos();

  // ---------- Dicas (regras, sem IA) ----------
  function dicas() {
    var corte = num("fim") - num("ini"), lista = [];
    if (arquivo && corte > 60) lista.push("⚠️ Corte de " + fmt(corte) + " é longo: Short bom tem 15–45s.");
    else if (arquivo && corte > 0 && corte < 8) lista.push("⚠️ Corte curtinho (" + fmt(corte) + "): mira pelo menos 15s.");
    else if (arquivo && corte > 0) lista.push("✅ Corte de " + fmt(corte) + ": tamanho bom.");
    if (arquivo && !$("gancho").value.trim()) lista.push("🎣 Sem gancho o povo passa direto.");
    if (arquivo && !$("cta").value.trim()) lista.push("📣 Sem chamada final ninguém segue nem compra.");
    if (num("zoom") > 1.6) lista.push("🔎 Zoom forte perde qualidade: confere o preview.");
    $("dicas").innerHTML = lista.map(function (d) { return "<li>" + d + "</li>"; }).join("");
  }
  dicas();

  // ---------- Texto como imagem (canvas) ----------
  function desenharTexto(ctx, texto, W, H, posicao, estilo) {
    var base = Math.round(W * 0.075);
    var fonte = estilo === "minimalista" ? Math.round(base * 0.72) : base;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    function linhas() {
      ctx.font = "900 " + fonte + "px system-ui, sans-serif";
      var palavras = texto.toUpperCase().split(/\s+/), ls = [], atual = "";
      palavras.forEach(function (p) {
        var teste = atual ? atual + " " + p : p;
        if (ctx.measureText(teste).width > W * 0.88 && atual) { ls.push(atual); atual = p; }
        else atual = teste;
      });
      if (atual) ls.push(atual);
      return ls;
    }
    var ls = linhas();
    while (ls.length > 4 && fonte > 24) { fonte -= 6; ls = linhas(); }
    var altura = ls.length * (fonte + 14) + 36;
    var y = posicao === "topo" ? Math.round(H * 0.07) : H - Math.round(H * 0.07) - altura;
    if (estilo === "classica") {
      ctx.fillStyle = "rgba(10,10,18,0.72)";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(W * 0.035, y, W * 0.93, altura, 28);
      else ctx.rect(W * 0.035, y, W * 0.93, altura);
      ctx.fill();
    }
    ctx.font = "900 " + fonte + "px system-ui, sans-serif";
    ctx.fillStyle = estilo === "amarela" ? "#ffd400" : "#ffffff";
    ctx.strokeStyle = "rgba(0,0,0,0.9)"; ctx.lineWidth = Math.max(4, fonte / 8);
    ls.forEach(function (linha, i) {
      var ly = y + 18 + (fonte + 14) * i + fonte / 2;
      ctx.strokeText(linha, W / 2, ly);
      ctx.fillText(linha, W / 2, ly);
    });
  }
  function textoPng(texto, posicao, W, H, estilo) {
    return new Promise(function (resolve) {
      var c = document.createElement("canvas");
      c.width = W; c.height = H;
      desenharTexto(c.getContext("2d"), texto, W, H, posicao, estilo);
      c.toBlob(function (blob) {
        blob.arrayBuffer().then(function (buf) { resolve(new Uint8Array(buf)); });
      }, "image/png");
    });
  }

  // ---------- Capa a partir do frame atual ----------
  $("capa").addEventListener("click", function () {
    var v = $("preview");
    if (!arquivo || !v.videoWidth) { toast("Importa um vídeo e pausa no melhor frame 📸"); return; }
    var p = PRESETS[$("preset").value] || PRESETS.vertical;
    var c = document.createElement("canvas");
    c.width = p.w; c.height = p.h;
    var ctx = c.getContext("2d");
    // Preenche a capa cortando o centro do frame (cover).
    var escala = Math.max(p.w / v.videoWidth, p.h / v.videoHeight);
    var w = v.videoWidth * escala, h = v.videoHeight * escala;
    ctx.drawImage(v, (p.w - w) / 2, (p.h - h) / 2, w, h);
    var texto = $("gancho").value.trim();
    if (texto) desenharTexto(ctx, texto, p.w, p.h, "baixo", $("legendaEstilo").value);
    c.toBlob(function (blob) {
      var url = URL.createObjectURL(blob);
      $("capaResultado").innerHTML =
        '<img src="' + url + '" alt="Capa gerada">' +
        '<a class="baixar" href="' + url + '" download="zero-capa.png">⬇️ Baixar capa (PNG ' + p.w + "×" + p.h + ")</a>";
      toast("Capa pronta 🖼️");
    }, "image/png");
  });

  // ---------- ffmpeg.wasm (preguiçoso, mesmo motor da versão leve) ----------
  function carregarScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src; s.onload = resolve;
      s.onerror = function () { reject(new Error("sem internet pra baixar o editor")); };
      document.head.appendChild(s);
    });
  }
  function garantirFfmpeg() {
    if (ffmpeg) return Promise.resolve(ffmpeg);
    progresso(5, "Baixando o editor (só na 1ª vez, ~30 MB)...");
    function baixarTexto(url) {
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error("falha ao baixar o editor (" + r.status + ")");
        return r.text();
      });
    }
    var scripts = [];
    if (!window.FFmpegWASM) scripts.push(carregarScript(FFMPEG_JS));
    return Promise.all(scripts).then(function () {
      if (!window.FFmpegWASM || !window.FFmpegWASM.FFmpeg)
        throw new Error("motor do editor não carregou");
      var ff = new window.FFmpegWASM.FFmpeg();
      ff.on("progress", function (ev) {
        if (exportando && ev.progress > 0) {
          progresso(15 + ev.progress * 80, "Exportando... " + Math.round(ev.progress * 100) + "% (não fecha a tela)");
        }
      });
      // Worker montado na mão (mesmo truque da versão leve): core embutido
      // num blob, importScripts vira no-op, .wasm direto da CDN com CORS.
      return Promise.all([baixarTexto(CORE_JS), baixarTexto(FFMPEG_WORKER)])
        .then(function (textos) {
          var codigoWorker =
            "self.importScripts = function () {};\n" + textos[0] + "\n;\n" +
            "self.createFFmpegCore = createFFmpegCore;\n" + textos[1] + "\n";
          var workerURL = URL.createObjectURL(new Blob([codigoWorker], { type: "text/javascript" }));
          progresso(10, "Ligando o editor...");
          return ff.load({ classWorkerURL: workerURL, coreURL: CORE_JS, wasmURL: CORE_WASM });
        }).then(function () { ffmpeg = ff; return ffmpeg; });
    }).catch(function (erro) {
      ffmpeg = null;
      throw new Error("não consegui baixar/ligar o editor (" +
        (erro && erro.message ? erro.message : erro) + "). Confere a internet e tenta de novo.");
    });
  }

  // ---------- Exportar ----------
  $("exportar").addEventListener("click", function () {
    if (exportando) return;
    if (!arquivo) { toast("Importa um vídeo primeiro 🎬"); return; }
    var ini = Math.max(0, num("ini")), fim = num("fim");
    if (fim <= ini) { toast("O fim tem que ser depois do início 😉"); return; }
    if (duracao && ini >= duracao) { toast("Início além do fim do vídeo 😬"); return; }
    var corte = fim - ini;
    var p = PRESETS[$("preset").value] || PRESETS.vertical;
    var W = p.w, H = p.h, estilo = $("estilo").value;
    var legenda = $("legendaEstilo").value;
    var gancho = $("gancho").value.trim(), cta = $("cta").value.trim();
    var zoom = Math.max(1, num("zoom") || 1);
    var volume = num("volume"), musVolume = num("musVolume");
    var musicaFile = $("musica").files[0] || null;
    var ducking = $("ducking").checked;

    exportando = true;
    $("exportar").disabled = true;
    $("resultado").innerHTML = "";

    garantirFfmpeg().then(function (ff) {
      progresso(12, "Preparando o vídeo...");
      return arquivo.arrayBuffer().then(function (buf) {
        var promessas = [ff.writeFile("entrada.mp4", new Uint8Array(buf))];
        var entradas = ["-ss", String(ini), "-t", String(corte), "-i", "entrada.mp4"];
        var zoomCrop = zoom > 1.01 ? "crop=iw/" + zoom.toFixed(2) + ":ih/" + zoom.toFixed(2) + "," : "";
        var filtros;
        if (estilo === "espelho") {
          filtros = "[0:v]split=2[bg][fg];" +
            "[bg]scale=" + W + ":" + H + ":force_original_aspect_ratio=increase,crop=" + W + ":" + H + ",boxblur=24:4[bg2];" +
            "[fg]" + zoomCrop + "scale=" + W + ":" + H + ":force_original_aspect_ratio=decrease[fg2];" +
            "[bg2][fg2]overlay=(W-w)/2:(H-h)/2,setsar=1[base]";
        } else if (estilo === "preenchido") {
          filtros = "[0:v]" + zoomCrop + "scale=" + W + ":" + H +
            ":force_original_aspect_ratio=increase,crop=" + W + ":" + H + ",setsar=1[base]";
        } else {
          filtros = "[0:v]" + zoomCrop + "scale='min(" + W + ",iw)':-2,setsar=1[base]";
        }
        var atual = "[base]", n = 0;
        if (gancho) {
          promessas.push(textoPng(gancho, "topo", W, H, legenda).then(function (png) {
            return ff.writeFile("gancho.png", png);
          }));
          entradas.push("-loop", "1", "-t", String(Math.min(3.5, corte)), "-i", "gancho.png");
          n++;
          filtros += ";" + atual + "[" + n + ":v]overlay=0:0:enable='between(t,0," +
            Math.min(3.5, corte) + ")'[v" + n + "]";
          atual = "[v" + n + "]";
        }
        if (cta && corte > 4) {
          promessas.push(textoPng(cta, "baixo", W, H, legenda).then(function (png) {
            return ff.writeFile("cta.png", png);
          }));
          entradas.push("-loop", "1", "-t", String(corte), "-i", "cta.png");
          n++;
          filtros += ";" + atual + "[" + n + ":v]overlay=0:0:enable='gte(t," +
            Math.max(0, corte - 3) + ")'[v" + n + "]";
          atual = "[v" + n + "]";
        }

        // Áudio: volume do vídeo + música opcional com ducking simples.
        var mapaAudio = "0:a?";
        if (musicaFile) {
          promessas.push(musicaFile.arrayBuffer().then(function (mbuf) {
            return ff.writeFile("musica.audio", new Uint8Array(mbuf));
          }));
          entradas.push("-stream_loop", "-1", "-i", "musica.audio");
          n++;
          filtros += ";[0:a]volume=" + volume.toFixed(2) + "[va]" +
            ";[" + n + ":a]atrim=0:" + corte + ",asetpts=PTS-STARTPTS,volume=" + musVolume.toFixed(2) + "[ma]";
          if (ducking) {
            filtros += ";[va]asplit=2[va1][va2]" +
              ";[ma][va1]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=300[duck]" +
              ";[va2][duck]amix=inputs=2:duration=first:dropout_transition=0[aout]";
          } else {
            filtros += ";[va][ma]amix=inputs=2:duration=first:dropout_transition=0[aout]";
          }
          mapaAudio = "[aout]";
        } else if (Math.abs(volume - 1) > 0.01) {
          filtros += ";[0:a]volume=" + volume.toFixed(2) + "[aout]";
          mapaAudio = "[aout]";
        }

        return Promise.all(promessas).then(function () {
          progresso(15, "Exportando... 0% (não fecha a tela)");
          var args = entradas.concat([
            "-filter_complex", filtros,
            "-map", atual, "-map", mapaAudio,
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
            "-pix_fmt", "yuv420p", "-r", "30",
            "-c:a", "aac", "-b:a", "128k",
            "-movflags", "+faststart", "-shortest", "saida.mp4"
          ]);
          return ff.exec(args).then(function (codigo) {
            if (codigo !== 0) throw new Error("o editor não conseguiu montar esse vídeo (código " + codigo + ")" +
              (musicaFile ? ". Se o vídeo não tem áudio, tira a música ou desmarca o ducking." : ""));
          });
        }).then(function () {
          return ff.readFile("saida.mp4").then(function (dados) {
            ["entrada.mp4", "saida.mp4", "gancho.png", "cta.png", "musica.audio"].forEach(function (f) {
              ff.deleteFile(f).catch(function () { /* pode não existir */ });
            });
            var blob = new Blob([dados.buffer], { type: "video/mp4" });
            videoPronto = blob;
            var url = URL.createObjectURL(blob);
            progresso(100, "Pronto! 🎉 " + (blob.size / 1048576).toFixed(1) + " MB · " + W + "×" + H);
            $("resultado").innerHTML =
              '<video src="' + url + '" controls playsinline></video>' +
              '<a class="baixar" href="' + url + '" download="zero-pro-corte.mp4">⬇️ Baixar vídeo pronto</a>' +
              '<p class="dica">Confere antes de postar — o Zero nunca posta sozinho (regra 6).</p>';
            toast("Vídeo exportado 🎬");
          });
        });
      });
    }).catch(function (erro) {
      progresso(0, "Deu ruim 😬 " + (erro && erro.message ? erro.message : erro) +
        ". Tenta um trecho mais curto ou vídeo menor.");
    }).then(function () {
      exportando = false;
      $("exportar").disabled = false;
    });
  });
})();
