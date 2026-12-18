// Agente Zero — PACOTE LOJINHA (máquinas/templates, sem IA e sem token).
// Nunca posta nem manda mensagem sozinho: só monta o texto pra pessoa aprovar.
(function () {
  "use strict";

  function limpar(s) { return String(s || "").trim().replace(/\s+/g, " "); }
  function semAcento(s) {
    return limpar(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function hashtag(s) {
    var h = semAcento(s).replace(/[^a-z0-9 ]/g, "").split(" ").filter(Boolean).join("");
    return h ? "#" + h : "";
  }
  function numero(v, padrao) {
    var n = Number(String(v == null ? "" : v).replace(",", "."));
    return isFinite(n) && n >= 0 ? n : (padrao || 0);
  }
  function moeda(v) { return "R$ " + Number(v || 0).toFixed(2).replace(".", ","); }
  function girar(lista, semente, quantidade) {
    var saida = [];
    for (var i = 0; i < quantidade; i++) saida.push(lista[(semente + i) % lista.length]);
    return saida;
  }

  function gerarPacote(entrada) {
    entrada = entrada || {};
    var produto = limpar(entrada.produto) || "produto da loja";
    var loja = limpar(entrada.canal) || "minha lojinha";
    var arroba = limpar(entrada.arroba);
    var publico = limpar(entrada.publico) || "quem passa por aqui";
    var beneficio = limpar(entrada.beneficio) || "qualidade com preço justo";
    var preco = numero(entrada.preco, 0);
    var precoTxt = preco > 0 ? moeda(preco) : "preço no direct/WhatsApp";
    var dias = Math.max(1, Math.min(30, Number(entrada.dias) || 7));
    var semente = semAcento(produto).split("").reduce(function (a, c) { return a + c.charCodeAt(0); }, 0);
    var hashtags = [hashtag(produto), hashtag(loja), "#lojinha", "#comprelocal", "#oferta"]
      .filter(function (h, i, a) { return h && a.indexOf(h) === i; }).join(" ");

    var moldesIdeias = [
      "Mostra {produto} na mão, de perto, sem filtro: “olha esse acabamento”",
      "Antes e depois usando {produto}",
      "3 jeitos de usar o {produto} que o cliente não imagina",
      "Cliente real falando de {produto} (com permissão dele)",
      "Bastidor: chegou reposição de {produto}, abrindo a caixa",
      "Comparando {produto} com o modelo comum, lado a lado",
      "Pergunta da semana sobre {produto}, respondida em 30s",
      "Oferta relâmpago de {produto} por {preco} só hoje, com horário pra acabar",
      "Combo: {produto} + item que combina, preço fechado a partir de {preco}",
      "Tour rápido pela loja terminando em {produto}"
    ];
    var ideias = girar(moldesIdeias, semente, 5).map(function (m, i) {
      return (i + 1) + ". " + m.split("{produto}").join(produto).split("{preco}").join(precoTxt);
    }).join("\n") + "\n💰 Preço pra falar no vídeo e fixar no comentário: " + precoTxt + " (" + produto + ").";

    var legendas = [
      "LEGENDA 1 — direta:",
      "Chegou " + produto + " aqui na " + loja + "! 🔥 " + beneficio + ", por " + precoTxt + ". Chama no WhatsApp/direct que eu separo o teu. " + hashtags,
      "",
      "LEGENDA 2 — benefício:",
      "Pra " + publico + ": " + produto + " pensado pra " + beneficio + ". " + precoTxt + (arroba ? " — segue " + arroba + " pra ver as novidades." : ".") + " " + hashtags,
      "",
      "LEGENDA 3 — urgência honesta:",
      "Últimas unidades de " + produto + " (" + precoTxt + "). Acabou, só na próxima reposição. Comenta “EU QUERO” que eu te chamo. " + hashtags
    ].join("\n");

    var tiposDia = [
      "Produto da semana: " + produto + " por " + precoTxt,
      "Bastidor da loja mostrando " + produto,
      "Depoimento de cliente que comprou " + produto,
      "Dica de uso: 3 jeitos de usar " + produto,
      "Oferta/combo do fim de semana: " + produto + " por " + precoTxt,
      "Perguntas e respostas nos stories sobre " + produto + " (" + precoTxt + ")",
      "Repost do post de " + produto + " que mais vendeu"
    ];
    var hoje = entrada.hoje ? new Date(entrada.hoje) : new Date();
    var calendario = [];
    for (var d = 0; d < dias; d++) {
      var data = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + d);
      var rotulo = data.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
      calendario.push(rotulo + " — " + tiposDia[d % tiposDia.length]);
    }

    var mensagens = [
      "WHATSAPP — primeiro atendimento:",
      "“Oi! Obrigado por chamar a " + loja + ". 😊 Tu procura o " + produto + "? Ele tá " + precoTxt + ". Quer que eu separe um pra ti?”",
      "",
      "WHATSAPP — preço e entrega:",
      "“O " + produto + " sai por " + precoTxt + ". A gente combina a entrega/retirada do jeito melhor pra ti. Qual teu bairro?”",
      "",
      "WHATSAPP — pós-venda:",
      "“Oi! Como foi com o " + produto + "? Se gostou, uma foto ou avaliação ajuda demais a lojinha. E qualquer dúvida, tô aqui. 🙏”",
      "",
      "INSTAGRAM — resposta no direct:",
      "“Oi! Que bom que tu viu o " + produto + ". Tá " + precoTxt + " e eu consigo separar o teu hoje. Me chama no WhatsApp pelo link da bio que a gente fecha rapidinho.”",
      "",
      "INSTAGRAM — comentário de preço:",
      "“Tá " + precoTxt + ", chama no direct que eu te passo os detalhes e já separo o teu. 🔥”"
    ].join("\n");

    return {
      ideias: ideias,
      legendas: legendas,
      calendario: calendario.join("\n"),
      mensagens: mensagens,
      hashtags: hashtags
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { gerarPacote: gerarPacote };
  }
  if (typeof document === "undefined") return;

  var $ = function (id) { return document.getElementById(id); };
  var botao = $("gerarLojinha");
  if (!botao) return;
  var blocos = [];

  function esc(s) {
    return String(s || "").replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg) {
    var t = $("toast"); if (!t) return;
    t.textContent = msg; t.classList.add("mostra");
    setTimeout(function () { t.classList.remove("mostra"); }, 2400);
  }

  botao.addEventListener("click", function () {
    var pacote = gerarPacote({
      produto: $("ljProduto").value,
      publico: $("ljPublico").value,
      beneficio: $("ljBeneficio").value,
      preco: $("ljPreco").value,
      dias: $("ljDias").value,
      canal: $("pCanal") ? $("pCanal").value : "",
      arroba: $("pArroba") ? $("pArroba").value : ""
    });
    blocos = [
      ["💡 Ideias de post e oferta", pacote.ideias],
      ["📝 Legendas de produto", pacote.legendas],
      ["🗓️ Calendário promocional", pacote.calendario],
      ["💬 Mensagens WhatsApp e Instagram", pacote.mensagens]
    ];
    $("resultadoLojinha").innerHTML = blocos.map(function (b, i) {
      return "<div class='resultado'><small>" + esc(b[0]) + "</small><pre class='bloco-copiavel'>" +
        esc(b[1]) + "</pre><button type='button' data-copiar-lojinha='" + i + "'>Copiar</button></div>";
    }).join("");
    $("resultadoLojinha").querySelectorAll("[data-copiar-lojinha]").forEach(function (b) {
      b.addEventListener("click", function () {
        var texto = blocos[Number(b.dataset.copiarLojinha)][1];
        if (navigator.clipboard) navigator.clipboard.writeText(texto).then(function () { toast("Copiado! 📋"); });
      });
    });
    var fala = $("fala");
    if (fala) fala.textContent = "Pacote lojinha pronto. Confere e aprova antes de postar.";
    try { localStorage.setItem("zero:lojinha", JSON.stringify(pacote)); } catch (e) {}
  });
})();
