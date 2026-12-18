// Agente Zero — PACOTE CRIADOR (máquinas/templates, sem IA e sem token).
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
  function girar(lista, semente, quantidade) {
    var saida = [];
    for (var i = 0; i < quantidade; i++) saida.push(lista[(semente + i) % lista.length]);
    return saida;
  }

  function gerarPacote(entrada) {
    entrada = entrada || {};
    var tema = limpar(entrada.tema) || "meu próximo vídeo";
    var canal = limpar(entrada.canal) || "meu canal";
    var arroba = limpar(entrada.arroba);
    var objetivo = entrada.objetivo || "inscritos";
    var formato = entrada.formato || "curiosidade";
    var dias = Math.max(1, Math.min(30, Number(entrada.dias) || 7));
    var live = limpar(entrada.live);
    var links = limpar(entrada.links);
    var semente = semAcento(tema).split("").reduce(function (a, c) { return a + c.charCodeAt(0); }, 0);

    var chamadas = {
      inscritos: "Se curtiu, se inscreve pra não perder o próximo.",
      views: "Assiste até o fim porque a melhor parte fica por último.",
      comentarios: "Comenta aí: tu faria igual ou diferente?",
      vendas: "O link tá na descrição e no comentário fixado."
    };
    var chamada = chamadas[objetivo] || chamadas.inscritos;

    var moldesIdeias = [
      "O detalhe de {tema} que quase ninguém percebeu",
      "Testei {tema} do jeito errado pra tu não errar",
      "{tema}: começo fraco, final absurdo",
      "3 erros em {tema} que travam qualquer criador",
      "O que acontece se levar {tema} até o limite?",
      "Antes e depois de {tema} em 30 segundos",
      "A verdade sobre {tema} que ninguém conta",
      "Desafio rápido: {tema} sem pausa",
      "Reagindo ao momento mais forte de {tema}",
      "Se eu começasse {tema} hoje, faria assim"
    ];
    var ideias = girar(moldesIdeias, semente, 5).map(function (m, i) {
      return (i + 1) + ". " + m.replace("{tema}", tema);
    }).join("\n");

    var roteiro = [
      "0–3s | GANCHO: “Tu não vai acreditar no que aconteceu com " + tema + ".”",
      "3–10s | CONTEXTO: mostra o problema ou a cena, sem enrolar.",
      "10–22s | VIRADA: entrega a parte mais forte e mantém a câmera no detalhe.",
      "22–27s | PROVA: repete o melhor momento ou mostra o resultado.",
      "27–30s | CHAMADA: “" + chamada + "”"
    ].join("\n");

    var tagsBase = [tema, canal, formato, "shorts", "video curto", "criador de conteudo"];
    var tags = tagsBase.map(semAcento).filter(Boolean).join(", ");
    var hashtags = [hashtag(tema), "#shorts", "#viral", hashtag(formato), hashtag(canal)]
      .filter(function (h, i, a) { return h && a.indexOf(h) === i; }).join(" ");

    var descricao = [
      tema + " — vídeo novo do " + canal + "!",
      chamada,
      live ? "Live às " + live + ". Cola com a gente!" : "",
      links,
      arroba ? "Segue também: " + arroba : "",
      hashtags
    ].filter(Boolean).join("\n");

    var tiposDia = {
      curiosidade: ["Curiosidade narrada", "Corte forte", "Pergunta pra audiência", "Bastidor rápido", "Curiosidade narrada", "Melhor momento da live", "Repost do melhor com gancho novo"],
      corte: ["Corte da live", "Momento engraçado", "Corte da live", "Pergunta pra audiência", "Melhor jogada/cena", "Corte da live", "Compilado da semana"],
      tutorial: ["Tutorial rápido", "Erro comum", "Antes e depois", "Dica de ferramenta", "Tutorial rápido", "Pergunta e resposta", "Resumo da semana"],
      desafio: ["Desafio parte 1", "Tentativa 2", "Resultado parcial", "Desafio com a audiência", "Tentativa final", "Bastidor do desafio", "Próximo desafio"]
    };
    var tipos = tiposDia[formato] || tiposDia.curiosidade;
    var hoje = entrada.hoje ? new Date(entrada.hoje) : new Date();
    var calendario = [];
    for (var d = 0; d < dias; d++) {
      var data = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + d);
      var rotulo = data.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
      calendario.push(rotulo + " — 12h: " + tipos[d % tipos.length] + " | 21h: corte/chamada da live");
    }

    var aberturaLive = [
      "“Fala, família! Hoje tem " + tema + " e eu quero vocês no chat.”",
      "“Quem chegou agora, já deixa o follow/inscrição pra fortalecer.”",
      "“Daqui a pouco tem o momento mais forte, fica aí.”",
      "“Comenta de onde tu tá assistindo que eu vou ler.”",
      "“No fim eu mostro o melhor momento e deixo o próximo passo.”"
    ].join("\n");

    var checklist = [
      "☐ Gancho forte nos primeiros 3 segundos",
      "☐ Legenda/texto legível no celular",
      "☐ Chamada cedo pra seguir/inscrever",
      "☐ Título diferente dos últimos vídeos",
      "☐ Capa/thumbnail diferente e legível",
      "☐ Descrição com links e hashtags",
      "☐ Vídeo relacionado/comentário fixado quando fizer sentido",
      "☐ Conferir legenda depois de publicar",
      "☐ Responder os primeiros comentários"
    ].join("\n");

    return {
      ideias: ideias,
      roteiro: roteiro,
      descricao: descricao,
      tags: tags,
      hashtags: hashtags,
      calendario: calendario.join("\n"),
      aberturaLive: aberturaLive,
      checklist: checklist
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { gerarPacote: gerarPacote };
  }
  if (typeof document === "undefined") return;

  var $ = function (id) { return document.getElementById(id); };
  var botao = $("gerarCriador");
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
      tema: $("crTema").value,
      objetivo: $("crObjetivo").value,
      formato: $("crFormato").value,
      dias: $("crDias").value,
      canal: $("pCanal") ? $("pCanal").value : "",
      arroba: $("pArroba") ? $("pArroba").value : "",
      live: $("pLive") ? $("pLive").value : "",
      links: $("pLinks") ? $("pLinks").value : ""
    });
    blocos = [
      ["💡 5 ideias", pacote.ideias],
      ["🎬 Roteiro de 30 segundos", pacote.roteiro],
      ["📝 Descrição pronta", pacote.descricao],
      ["🏷️ Tags", pacote.tags],
      ["#️⃣ Hashtags", pacote.hashtags],
      ["🗓️ Calendário de conteúdo", pacote.calendario],
      ["🔴 Abertura e chamadas da live", pacote.aberturaLive],
      ["✅ Checklist de postagem", pacote.checklist]
    ];
    $("resultadoCriador").innerHTML = blocos.map(function (b, i) {
      return "<div class='resultado'><small>" + esc(b[0]) + "</small><pre class='bloco-copiavel'>" +
        esc(b[1]) + "</pre><button type='button' data-copiar-criador='" + i + "'>Copiar</button></div>";
    }).join("");
    $("resultadoCriador").querySelectorAll("[data-copiar-criador]").forEach(function (b) {
      b.addEventListener("click", function () {
        var texto = blocos[Number(b.dataset.copiarCriador)][1];
        if (navigator.clipboard) navigator.clipboard.writeText(texto).then(function () { toast("Copiado! 📋"); });
      });
    });
    var fala = $("fala");
    if (fala) fala.textContent = "Pacote criador pronto. Confere e aprova antes de postar.";
    try { localStorage.setItem("zero:criador", JSON.stringify(pacote)); } catch (e) {}
  });
})();
