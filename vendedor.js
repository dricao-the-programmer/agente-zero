// Agente Zero — PACOTE VENDEDOR (máquinas/templates, sem IA e sem token).
// Nunca manda mensagem sozinho: só monta o texto pra pessoa aprovar e enviar.
(function () {
  "use strict";

  function limpar(s) { return String(s || "").trim().replace(/\s+/g, " "); }
  function numero(v, padrao) {
    var n = Number(String(v == null ? "" : v).replace(",", "."));
    return isFinite(n) && n >= 0 ? n : (padrao || 0);
  }
  function moeda(v) {
    return "R$ " + Number(v || 0).toFixed(2).replace(".", ",");
  }

  function gerarPacote(entrada) {
    entrada = entrada || {};
    var produto = limpar(entrada.produto) || "meu serviço";
    var publico = limpar(entrada.publico) || "quem precisa disso";
    var beneficio = limpar(entrada.beneficio) || "resolver isso sem dor de cabeça";
    var canal = limpar(entrada.canal) || "meu canal";
    var preco = numero(entrada.preco, 0);
    var meta = numero(entrada.meta, 500);
    var taxa = Math.min(90, numero(entrada.taxa, 0));
    var precoTxt = preco > 0 ? moeda(preco) : "o valor que combinarmos";

    var mensagens = [
      "PRIMEIRO CONTATO (sem pressão):",
      "“Oi! Vi teu perfil e lembrei de uma coisa: eu trabalho com " + produto + " pra " + publico + ". Se fizer sentido pra ti, te mostro um exemplo rapidinho, sem compromisso. Posso mandar?”",
      "",
      "APRESENTAÇÃO:",
      "“Funciona assim: com " + produto + " tu consegue " + beneficio + ". O investimento é " + precoTxt + " e eu acompanho o começo de perto pra não ficar dúvida.”",
      "",
      "FECHAMENTO:",
      "“Quer que eu já deixe tua vaga/pedido reservado? Aí a gente acerta os detalhes e tu só aprova antes de qualquer coisa sair.”",
      "",
      "PÓS-VENDA:",
      "“Passando pra saber se deu tudo certo por aí. Qualquer dúvida me chama, e se conhecer alguém que precise de " + produto + ", indicação tua vale ouro pra mim. 🙏”"
    ].join("\n");

    var objecoes = [
      "“TÁ CARO” → “Entendo. Pensa no custo de continuar sem " + beneficio + ": é isso que o " + produto + " resolve. Se quiser, começo com o pacote menor e tu sente o resultado antes de subir.”",
      "“VOU PENSAR” → “Claro, pensa com calma. Só me diz o que pesa mais pra ti: preço, tempo ou confiança? Aí eu te respondo direto, sem enrolação.”",
      "“TÔ SEM TEMPO” → “Justamente por isso: a ideia é tu gastar menos tempo, não mais. Eu deixo tudo pronto e tu só aprova.”",
      "“JÁ TENHO QUEM FAÇA” → “Boa, então tu já sabe o valor disso. Se um dia precisar de reforço ou quiser comparar, me chama que eu mostro meu trabalho sem compromisso.”",
      "“MANDA MAIS INFORMAÇÃO” → “Mando sim! Resumo rápido: " + produto + ", pra " + publico + ", com foco em " + beneficio + ", por " + precoTxt + ". Quer que eu te mostre um exemplo?”"
    ].join("\n\n");

    var followup = [
      "DIA 1: “Oi! Só passando pra saber se tu viu minha mensagem sobre " + produto + ". Quer que eu te mande um exemplo?”",
      "DIA 3: “Fala! Separei um exemplo pensando no teu caso. Posso te mostrar em 1 minutinho?”",
      "DIA 7: “Última chamada por aqui pra não te encher: se " + produto + " fizer sentido agora, me responde com um ‘quero’ que eu cuido do resto. Se não for o momento, tá tudo certo também. 🙏”",
      "",
      "Regra do Zero: follow-up é lembrete educado, não cobrança. Sem resposta depois do dia 7, para."
    ].join("\n");

    var liquido = preco * (1 - taxa / 100);
    var vendasMeta = liquido > 0 ? Math.ceil(meta / liquido) : 0;
    var calculadora = preco > 0 ? [
      "Preço de venda: " + moeda(preco),
      "Taxa/desconto considerado: " + taxa + "%",
      "Sobra por venda: " + moeda(liquido),
      "Meta do mês: " + moeda(meta),
      "Vendas pra bater a meta: " + vendasMeta,
      "Isso dá umas " + Math.ceil(vendasMeta / 4) + " venda(s) por semana.",
      "",
      "Conta feita na mão pelo Zero: confere a taxa real da plataforma antes de fechar preço."
    ].join("\n") : "Preenche o preço pra eu fazer a conta da meta.";

    var linhas = String(entrada.clientes || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    var clientes = linhas.map(function (l) {
      var partes = l.split("-").map(function (p) { return p.trim(); });
      return { nome: partes[0] || l, prazo: partes[1] || "sem prazo", status: partes[2] || "a falar" };
    });
    clientes.sort(function (a, b) { return a.prazo.localeCompare(b.prazo); });
    var organizador = clientes.length ? clientes.map(function (c, i) {
      return (i + 1) + ". " + c.nome + " — prazo: " + c.prazo + " — status: " + c.status;
    }).join("\n") + "\n\nTotal: " + clientes.length + " cliente(s) na lista. Um por vez, sem atropelar." :
      "Escreve um cliente por linha assim: nome - prazo - status\nEx.: Maria - 20/12 - aguardando resposta";

    return {
      mensagens: mensagens,
      objecoes: objecoes,
      followup: followup,
      calculadora: calculadora,
      organizador: organizador,
      canal: canal
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { gerarPacote: gerarPacote };
  }
  if (typeof document === "undefined") return;

  var $ = function (id) { return document.getElementById(id); };
  var botao = $("gerarVendedor");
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
      produto: $("vdProduto").value,
      publico: $("vdPublico").value,
      beneficio: $("vdBeneficio").value,
      preco: $("vdPreco").value,
      meta: $("vdMeta").value,
      taxa: $("vdTaxa").value,
      clientes: $("vdClientes").value,
      canal: $("pCanal") ? $("pCanal").value : ""
    });
    blocos = [
      ["💬 Mensagens de venda", pacote.mensagens],
      ["🛡️ Respostas a objeções", pacote.objecoes],
      ["🔁 Follow-up (dia 1, 3 e 7)", pacote.followup],
      ["🧮 Calculadora de preço e meta", pacote.calculadora],
      ["🗂️ Organizador de clientes e prazos", pacote.organizador]
    ];
    $("resultadoVendedor").innerHTML = blocos.map(function (b, i) {
      return "<div class='resultado'><small>" + esc(b[0]) + "</small><pre class='bloco-copiavel'>" +
        esc(b[1]) + "</pre><button type='button' data-copiar-vendedor='" + i + "'>Copiar</button></div>";
    }).join("");
    $("resultadoVendedor").querySelectorAll("[data-copiar-vendedor]").forEach(function (b) {
      b.addEventListener("click", function () {
        var texto = blocos[Number(b.dataset.copiarVendedor)][1];
        if (navigator.clipboard) navigator.clipboard.writeText(texto).then(function () { toast("Copiado! 📋"); });
      });
    });
    var fala = $("fala");
    if (fala) fala.textContent = "Pacote vendedor pronto. Eu monto, tu aprova e manda.";
    try { localStorage.setItem("zero:vendedor", JSON.stringify(pacote)); } catch (e) {}
  });
})();
