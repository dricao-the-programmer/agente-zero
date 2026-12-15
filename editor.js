// Agente Zero — EDITOR DE VÍDEO (sem IA, sem servidor, sem custo).
// O vídeo nunca sai do aparelho: o processamento é no navegador, com
// ffmpeg.wasm carregado da CDN só quando a pessoa aperta "Editar"
// (carregamento preguiçoso — quem não usa o editor não baixa nada).
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  if (!$("tela-editor")) return;

  // Motor 0.12 SINGLE-THREAD (@ffmpeg/core, sem SharedArrayBuffer):
  // o GitHub Pages não manda COOP/COEP, então o core antigo (0.11,
  // multi-thread) nunca carregava aqui — era o erro "is not ready".
  var CDN = "https://cdn.jsdelivr.net/npm";
  var FFMPEG_JS = CDN + "/@ffmpeg/ffmpeg@0.12.15/dist/umd/ffmpeg.js";
  var FFMPEG_WORKER = CDN + "/@ffmpeg/ffmpeg@0.12.15/dist/umd/814.ffmpeg.js";
  var CORE_JS = CDN + "/@ffmpeg/core@0.12.10/dist/umd/ffmpeg-core.js";
  var CORE_WASM = CDN + "/@ffmpeg/core@0.12.10/dist/umd/ffmpeg-core.wasm";

  var arquivo = null;      // File escolhido
  var duracao = 0;         // segundos do vídeo original
  var ffmpeg = null;       // instância do ffmpeg.wasm
  var editando = false;
  var videoPronto = null;  // Blob do corte editado (pra baixar/compartilhar)

  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("mostra");
    setTimeout(function () { t.classList.remove("mostra"); }, 3200);
  }
  function falar(msg) { $("fala").textContent = msg; }
  function fmt(s) {
    s = Math.max(0, Math.round(s || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  function progresso(pct, texto) {
    $("edProgressoWrap").hidden = false;
    $("edProgresso").style.width = Math.min(100, Math.max(0, pct)) + "%";
    if (texto) $("edStatus").textContent = texto;
  }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  // Título + legenda que acompanham o vídeo no compartilhar: usa a última
  // criação da tela Título+legenda; sem ela, monta do gancho + chamada.
  function textoCompartilhar(gancho, cta) {
    try {
      var c = JSON.parse(localStorage.getItem("zero:ultimaCriacao") || "null");
      if (c && (c.titulo || c.legenda)) {
        return { titulo: c.titulo || gancho || "Vídeo do Agente Zero",
                 texto: [c.titulo, c.legenda].filter(Boolean).join("\n\n") };
      }
    } catch (e) { /* segue pro plano B */ }
    var partes = [gancho, cta].filter(Boolean);
    return { titulo: gancho || "Vídeo do Agente Zero", texto: partes.join("\n") };
  }
  // Compartilhar pelas redes do aparelho (Web Share API): abre a folha de
  // compartilhamento do celular (YouTube, Instagram, WhatsApp...). Sem
  // vincular conta, sem senha — quem posta é a pessoa, na tela do app dela.
  function compartilhar() {
    var aviso = $("edCompartilharAviso");
    if (!videoPronto) { toast("Edita um vídeo primeiro 🎬"); return; }
    var arquivoVideo = new File([videoPronto], "zero-corte.mp4", { type: "video/mp4" });
    var legenda = ($("edLegendaCompartilhar") || {}).value || "";
    var titulo = legenda.split("\n")[0].trim() || "Vídeo do Agente Zero";
    var comTexto = { title: titulo, text: legenda, files: [arquivoVideo] };
    var soArquivo = { files: [arquivoVideo] };
    function semSuporte() {
      if (aviso) aviso.textContent =
        "⚠️ Este navegador não compartilha arquivo direto. Baixa o vídeo e posta pelo app da rede — a legenda tá aqui em cima pra copiar.";
      toast("Sem compartilhar aqui: baixa o vídeo ⬇️");
    }
    if (!navigator.share || !navigator.canShare) { semSuporte(); return; }
    // Alguns aparelhos aceitam arquivo mas não arquivo+texto juntos:
    // tenta completo, depois só o arquivo.
    var dados = navigator.canShare(comTexto) ? comTexto
      : (navigator.canShare(soArquivo) ? soArquivo : null);
    if (!dados) { semSuporte(); return; }
    navigator.share(dados).then(function () {
      if (aviso) aviso.textContent = "📤 Folha de compartilhamento aberta: escolhe a rede e confirma lá. O Zero nunca posta sozinho (regra 6).";
    }).catch(function (erro) {
      if (erro && erro.name === "AbortError") return; // pessoa desistiu: tudo bem
      if (dados === comTexto && navigator.canShare(soArquivo)) {
        navigator.share(soArquivo).catch(function (e2) {
          if (!e2 || e2.name !== "AbortError") semSuporte();
        });
      } else semSuporte();
    });
  }

  // ---------- Escolha do vídeo ----------
  $("edArquivo").addEventListener("change", function (ev) {
    arquivo = ev.target.files[0] || null;
    videoPronto = null;
    $("edResultado").innerHTML = "";
    if (!arquivo) return;
    var url = URL.createObjectURL(arquivo);
    var video = $("edPreview");
    video.src = url; video.hidden = false;
    video.onloadedmetadata = function () {
      duracao = video.duration || 0;
      $("edInicio").value = 0;
      $("edFim").value = Math.round(Math.min(duracao, 45));
      $("edInfo").textContent =
        arquivo.name + " · " + fmt(duracao) + " · " +
        (arquivo.size / 1048576).toFixed(1) + " MB · " +
        video.videoWidth + "×" + video.videoHeight;
      atualizarDicas();
      falar("Vídeo na mão! Escolhe o trecho e o estilo que eu corto.");
    };
    // Chamada final já vem com o canal/@ do perfil ativo, se houver.
    try {
      var perfilAtual = localStorage.getItem("zero:perfilAtual") || "gisele";
      var dados = JSON.parse(localStorage.getItem("zero:" + perfilAtual) || "{}");
      var canal = (dados.perfil && (dados.perfil.arroba || dados.perfil.canal)) || "";
      if (canal && !$("edCta").value) $("edCta").value = "Segue " + canal + "!";
    } catch (e) { /* sem perfil salvo: segue vazio */ }
  });

  // ---------- Dicas do Zé (regras, sem IA) ----------
  function atualizarDicas() {
    var ini = Number($("edInicio").value) || 0;
    var fim = Number($("edFim").value) || 0;
    var corte = fim - ini;
    var dicas = [];
    if (corte > 60) dicas.push("⚠️ Corte de " + fmt(corte) + " é longo: Short bom tem 15–45s. Encurta sem dó.");
    else if (corte > 0 && corte < 8) dicas.push("⚠️ Corte curtinho demais (" + fmt(corte) + "): mira pelo menos 15s pra fisgar.");
    else if (corte > 0) dicas.push("✅ Corte de " + fmt(corte) + ": tamanho bom pra Short/Reels.");
    if (!$("edGancho").value.trim()) dicas.push("🎣 Sem gancho o povo passa direto: escreve a frase mais forte do vídeo.");
    else dicas.push("🎣 Gancho nos primeiros 3s: é ele que segura o dedo do povo.");
    if (!$("edCta").value.trim()) dicas.push("📣 Sem chamada final ninguém segue: bota teu @ no fim.");
    if (arquivo && arquivo.size > 200 * 1048576) dicas.push("🐘 Vídeo pesado (" + (arquivo.size / 1048576).toFixed(0) + " MB): pode demorar ou travar no celular. Prefere trecho curto.");
    $("edDicas").innerHTML = dicas.map(function (d) { return "<li>" + d + "</li>"; }).join("");
  }
  ["edInicio", "edFim", "edGancho", "edCta"].forEach(function (id) {
    $(id).addEventListener("input", atualizarDicas);
  });
  atualizarDicas();

  // ---------- Texto como imagem (canvas) ----------
  // Evita depender de fonte dentro do ffmpeg: o Zé desenha o texto
  // num PNG transparente 720×1280 e o ffmpeg só sobrepõe.
  function textoPng(texto, posicao) {
    return new Promise(function (resolve) {
      var c = document.createElement("canvas");
      c.width = 720; c.height = 1280;
      var ctx = c.getContext("2d");
      var fonte = 54;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      function linhas() {
        ctx.font = "900 " + fonte + "px system-ui, sans-serif";
        var palavras = texto.toUpperCase().split(/\s+/), ls = [], atual = "";
        palavras.forEach(function (p) {
          var teste = atual ? atual + " " + p : p;
          if (ctx.measureText(teste).width > 640 && atual) { ls.push(atual); atual = p; }
          else atual = teste;
        });
        if (atual) ls.push(atual);
        return ls;
      }
      var ls = linhas();
      while (ls.length > 4 && fonte > 30) { fonte -= 6; ls = linhas(); }
      var altura = ls.length * (fonte + 14) + 36;
      var y = posicao === "topo" ? 90 : 1280 - 90 - altura;
      ctx.fillStyle = "rgba(10,10,18,0.72)";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(24, y, 672, altura, 28); else ctx.rect(24, y, 672, altura);
      ctx.fill();
      ctx.font = "900 " + fonte + "px system-ui, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "rgba(0,0,0,0.85)"; ctx.lineWidth = 6;
      ls.forEach(function (linha, i) {
        var ly = y + 18 + (fonte + 14) * i + fonte / 2;
        ctx.strokeText(linha, 360, ly);
        ctx.fillText(linha, 360, ly);
      });
      c.toBlob(function (blob) {
        blob.arrayBuffer().then(function (buf) { resolve(new Uint8Array(buf)); });
      }, "image/png");
    });
  }

  // ---------- ffmpeg.wasm (preguiçoso) ----------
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
        if (editando && ev.progress > 0) {
          progresso(15 + ev.progress * 80,
            "Editando... " + Math.round(ev.progress * 100) + "% (não fecha a tela)");
        }
      });
      // Por que montar o worker na mão? A classe FFmpeg cria o worker como
      // type:"module" quando recebe classWorkerURL, e worker module NÃO tem
      // importScripts — era assim que o worker tentava importar o core:
      // importScripts(blob) estourava e o plano B dele (import dinâmico que
      // o webpack trocou por um stub) respondia "Cannot find module
      // 'blob:...'". Sem classWorkerURL, ele criaria o worker direto da CDN
      // (outro domínio) e o navegador barra.
      // Saída: baixar o core + o worker da CDN (ela manda CORS liberado) e
      // juntar os dois num blob só, com importScripts virando no-op (o core
      // já vai embutido) e createFFmpegCore exposto em self, que é onde o
      // worker procura. O .wasm fica como URL direta da CDN: o core baixa
      // com fetch e a CDN manda access-control-allow-origin: *.
      return Promise.all([baixarTexto(CORE_JS), baixarTexto(FFMPEG_WORKER)])
        .then(function (textos) {
          var codigoWorker =
            "self.importScripts = function () {};\n" +
            textos[0] + "\n;\n" +
            "self.createFFmpegCore = createFFmpegCore;\n" +
            textos[1] + "\n";
          var workerURL = URL.createObjectURL(
            new Blob([codigoWorker], { type: "text/javascript" }));
          progresso(10, "Ligando o editor...");
          return ff.load({
            classWorkerURL: workerURL,
            coreURL: CORE_JS,
            wasmURL: CORE_WASM
          });
        }).then(function () {
        ffmpeg = ff; // só guarda DEPOIS que ligou: se falhar, tenta de novo
        return ffmpeg;
      });
    }).catch(function (erro) {
      ffmpeg = null;
      throw new Error("não consegui baixar/ligar o editor (" +
        (erro && erro.message ? erro.message : erro) +
        "). Confere a internet/Wi-Fi e aperta Editar de novo.");
    });
  }

  // ---------- Editar ----------
  $("edEditar").addEventListener("click", function () {
    if (editando) return;
    if (!arquivo) { toast("Escolhe um vídeo primeiro 🎬"); return; }
    var ini = Math.max(0, Number($("edInicio").value) || 0);
    var fim = Number($("edFim").value) || 0;
    if (fim <= ini) { toast("O fim tem que ser depois do início 😉"); return; }
    if (duracao && ini >= duracao) { toast("Início além do fim do vídeo 😬"); return; }
    var corte = fim - ini;
    var estilo = $("edEstilo").value;
    var gancho = $("edGancho").value.trim();
    var cta = $("edCta").value.trim();

    editando = true;
    $("edEditar").disabled = true;
    $("edResultado").innerHTML = "";
    falar("Editando no teu aparelho mesmo. Segura aí...");

    garantirFfmpeg().then(function (ff) {
      progresso(12, "Preparando o vídeo...");
      return arquivo.arrayBuffer().then(function (buf) {
        var escrita = ff.writeFile("entrada.mp4", new Uint8Array(buf));
        var entradas = ["-ss", String(ini), "-t", String(corte), "-i", "entrada.mp4"];
        var filtros, mapa = "[v]";
        if (estilo === "espelho") {
          // Fundo desfocado/espelho + vídeo inteiro na frente (formato do canal).
          filtros = "[0:v]split=2[bg][fg];" +
            "[bg]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,boxblur=24:4[bg2];" +
            "[fg]scale=720:-2[fg2];[bg2][fg2]overlay=(W-w)/2:(H-h)/2,setsar=1[base]";
        } else if (estilo === "preenchido") {
          filtros = "[0:v]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1[base]";
        } else { // original: só corta, mantém o formato (máx. 720 de largura)
          filtros = "[0:v]scale='min(720,iw)':-2,setsar=1[base]";
        }
        var promessas = [escrita];
        var atual = "[base]", n = 0;
        if (gancho) {
          promessas.push(textoPng(gancho, "topo").then(function (png) {
            return ff.writeFile("gancho.png", png);
          }));
          entradas.push("-loop", "1", "-t", String(Math.min(3.5, corte)), "-i", "gancho.png");
          n++;
          filtros += ";" + atual + "[" + n + ":v]overlay=0:0:enable='between(t,0," +
            Math.min(3.5, corte) + ")'[v" + n + "]";
          atual = "[v" + n + "]";
        }
        if (cta && corte > 4) {
          promessas.push(textoPng(cta, "baixo").then(function (png) {
            return ff.writeFile("cta.png", png);
          }));
          entradas.push("-loop", "1", "-t", String(corte), "-i", "cta.png");
          n++;
          filtros += ";" + atual + "[" + n + ":v]overlay=0:0:enable='gte(t," +
            Math.max(0, corte - 3) + ")'[v" + n + "]";
          atual = "[v" + n + "]";
        }
        mapa = atual;
        return Promise.all(promessas).then(function () {
          progresso(15, "Editando... 0% (não fecha a tela)");
          var args = entradas.concat([
            "-filter_complex", filtros,
            "-map", mapa, "-map", "0:a?",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
            "-pix_fmt", "yuv420p", "-r", "30",
            "-c:a", "aac", "-b:a", "128k",
            "-movflags", "+faststart", "-shortest", "saida.mp4"
          ]);
          return ff.exec(args).then(function (codigo) {
            if (codigo !== 0) throw new Error("o editor não conseguiu montar esse vídeo (código " + codigo + ")");
          });
        }).then(function () {
          return ff.readFile("saida.mp4").then(function (dados) {
          ["entrada.mp4", "saida.mp4", "gancho.png", "cta.png"].forEach(function (f) {
            ff.deleteFile(f).catch(function () { /* arquivo pode não existir */ });
          });
          var blob = new Blob([dados.buffer], { type: "video/mp4" });
          videoPronto = blob;
          var url = URL.createObjectURL(blob);
          var acompanha = textoCompartilhar(gancho, cta);
          progresso(100, "Pronto! 🎉 " + (blob.size / 1048576).toFixed(1) + " MB");
          $("edResultado").innerHTML =
            '<video src="' + url + '" controls playsinline style="width:100%;border-radius:14px"></video>' +
            '<label>Título + legenda que acompanham o vídeo<textarea id="edLegendaCompartilhar" rows="5">' +
              esc(acompanha.texto) + '</textarea></label>' +
            '<button type="button" id="edCompartilhar" class="primario grande compartilhar">📤 Compartilhar nas redes</button>' +
            '<a class="grande baixar" href="' + url + '" download="zero-corte.mp4">⬇️ Baixar vídeo pronto</a>' +
            '<p class="dica" id="edCompartilharAviso">Compartilhar abre as redes do teu aparelho (YouTube, Instagram, WhatsApp...) com o vídeo junto — sem vincular conta nem senha. Alguns apps ignoram a legenda: se acontecer, copia daqui e cola lá. Confere antes de postar — o Zero nunca posta sozinho (regra 6).</p>';
          $("edCompartilhar").addEventListener("click", compartilhar);
          falar("Corte pronto! Compartilha nas redes ou baixa aí.");
          toast("Vídeo editado 🎬");
          });
        });
      });
    }).catch(function (erro) {
      progresso(0, "Deu ruim 😬 " + (erro && erro.message ? erro.message : erro) +
        ". Tenta um trecho mais curto ou vídeo menor.");
      falar("Travou aqui. Trecho mais curto costuma resolver.");
    }).then(function () {
      editando = false;
      $("edEditar").disabled = false;
    });
  });
})();
