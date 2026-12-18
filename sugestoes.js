// Caixa de sugestões do Agente Zero.
// Sem conta, sem senha e sem servidor: monta um e-mail pré-preenchido
// (mailto) para adrianopr385@gmail.com e abre o app de e-mail da pessoa.
// Quem envia é a pessoa, apertando enviar no app dela — o Zero nunca
// manda mensagem sozinho (regra 6).
(function () {
  "use strict";
  var DESTINO = "adrianopr385@gmail.com";
  function $(id) { return document.getElementById(id); }
  var nome = $("sgNome"), tipo = $("sgTipo"), texto = $("sgTexto");
  var btnEnviar = $("sgEnviar"), btnCopiar = $("sgCopiar"), aviso = $("sgAviso");
  if (!nome || !tipo || !texto || !btnEnviar) return;

  function montar() {
    var quem = nome.value.trim() || "(não informou nome/@)";
    var assunto = "Sugestão pro Agente Zero [" + tipo.value + "]";
    var corpo = [
      "Sugestão enviada pela caixa de sugestões do Agente Zero",
      "",
      "Nome/@: " + quem,
      "Tipo: " + tipo.value,
      "",
      "Sugestão:",
      texto.value.trim(),
      "",
      "---",
      "Enviado pelo app Agente Zero"
    ].join("\n");
    return { assunto: assunto, corpo: corpo };
  }

  function validar() {
    if (!texto.value.trim()) {
      aviso.textContent = "Escreve a sugestão primeiro 😉";
      texto.focus();
      return false;
    }
    aviso.textContent = "";
    return true;
  }

  btnEnviar.addEventListener("click", function () {
    if (!validar()) return;
    var m = montar();
    var url = "mailto:" + DESTINO +
      "?subject=" + encodeURIComponent(m.assunto) +
      "&body=" + encodeURIComponent(m.corpo);
    aviso.textContent = "Abrindo teu app de e-mail com a sugestão pronta — é só apertar enviar lá 📩";
    window.location.href = url;
  });

  if (btnCopiar) {
    btnCopiar.addEventListener("click", function () {
      if (!validar()) return;
      var m = montar();
      var tudo = "Para: " + DESTINO + "\nAssunto: " + m.assunto + "\n\n" + m.corpo;
      function ok() { aviso.textContent = "Copiado! Cola no teu e-mail ou onde quiser 📋"; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(tudo).then(ok, function () { aviso.textContent = "Não consegui copiar aqui 😬"; });
      } else {
        var ta = document.createElement("textarea");
        ta.value = tudo; document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); ok(); } catch (e) { aviso.textContent = "Não consegui copiar aqui 😬"; }
        ta.remove();
      }
    });
  }
})();
