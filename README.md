# Agente Zero 🤖

Assistente gratuito para criadores de conteúdo, feito para rodar
direto no celular — **sem inteligência artificial, sem custo por
uso e sem loja de aplicativos**.

👉 **Usar agora:** https://dricao-the-programmer.github.io/agente-zero/

Cada pessoa preenche o perfil **"Meu canal"** com o nome do canal,
o @ e o assunto dela. Os dados ficam salvos no próprio aparelho.

## O que ele faz

- ✍️ **Título + legenda** — monta opções de título com gancho de
  curiosidade e legenda com chamada para seguir, a partir do tema
  do vídeo.
- 🎬 **Editor de vídeo** — corta o vídeo no próprio navegador, em
  formato vertical 9:16 com fundo espelho/desfocado, gancho de
  texto no começo e chamada final. O vídeo nunca sai do aparelho.
- 🎤 **Ditado por voz** — fala e ele escreve; no editor, comandos
  como "gancho...", "começa em 10", "termina em 45" e "edita".
- 🗓️ **Grade da semana** — organiza os horários de postagem.
- 🎯 **Metas** — acompanha números atuais e objetivos do canal.
- 💡 **Caixinha de ideias** — guarda ideias para não perder nenhuma.
- ✅ **Checklist pré-live** — confere tudo antes de entrar ao vivo.

O Agente Zero **nunca posta nem manda mensagem sozinho**: ele
prepara, e quem aprova e publica é sempre o criador.

## Como instalar no celular

1. Abre o link acima no navegador do celular.
2. **Android (Chrome):** menu ⋮ → **Instalar app** (ou
   **Adicionar à tela inicial**).
3. **iPhone (Safari):** botão **Compartilhar** →
   **Adicionar à Tela de Início**.

Vira um ícone na tela inicial, abre em tela cheia e funciona
offline depois da primeira abertura. Pesa menos que uma foto;
só o editor baixa um pacote maior (~30 MB) na primeira vez que
é usado — nessa hora, prefere Wi-Fi.

## Como foi feito

HTML, CSS e JavaScript puros, sem framework e sem etapa de
build. É um PWA (aplicativo web instalável): `manifest.json`
dá a identidade do app e o service worker (`sw.js`) guarda os
arquivos para abrir offline. Os dados do usuário ficam no
`localStorage` do aparelho. O editor usa ffmpeg.wasm, carregado
só quando a pessoa aperta "Editar", e o ditado usa o
reconhecimento de voz do próprio navegador (pt-BR).

## Sobre

Primeiro projeto publicado de **Dricão**, criador do canal
*Dricão e os Crias* e estudante de programação. O Agente Zero
nasceu para tirar o trabalho repetitivo do canal das costas do
criador — e virou o primeiro item do portfólio.
