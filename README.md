# Agente Zero — aplicativo instalável (PWA) 🤖

O rostinho do Zero como aplicativo de celular, **sem loja de
aplicativos e sem custo**: HTML/CSS/JS puro, sem build, sem IA,
sem token. Ele monta título + legenda, grade da semana, metas,
caixinha de ideias, textos salvos e checklist pré-live, nos
perfis **Dricão** e **Gisele**, e **nunca posta sozinho**.

## O que tem aqui

| Arquivo | Pra que serve |
|---|---|
| `index.html` | As telas do app |
| `styles.css` | O visual (tema escuro, botões grandes) |
| `app.js` | As máquinas + salvar no aparelho (localStorage) |
| `manifest.json` | A "identidade" do app instalável (nome, ícone, cor) |
| `sw.js` | Service worker: abre offline depois da 1ª visita |
| `icons/` | Ícone do robô (192, 512 e maskable) |
| `config.js` | Onde colar as chaves do Supabase (opcional) |
| `sync.js` | Camada de sincronização preparada pro Supabase |
| `supabase-schema.sql` | Tabela do banco, com aviso de segurança |

Sem configurar nada, o app já funciona inteiro: os dados ficam
**neste aparelho** (localStorage), separados por perfil. Dá pra
exportar/importar em JSON na aba ✅ Live.

## Passo 1 — Dar uma casa gratuita na internet (escolhe UMA)

O app precisa estar num endereço `https://` pra poder instalar
no celular. As três opções são gratuitas e servem esta pasta
do jeito que ela está (site estático, sem build):

### Opção A — Netlify (arrastar e soltar, a mais fácil)
1. Cria conta gratuita em netlify.com (dá pra entrar com Google).
2. Na tela inicial, arrasta a pasta `app/` inteira pra área
   "Drag and drop your site folder here".
3. Pronto: ele te dá um endereço tipo `https://algum-nome.netlify.app`.
4. Pra atualizar depois: aba **Deploys** → arrasta a pasta de novo.

### Opção B — Vercel
1. Cria conta gratuita em vercel.com.
2. **Add New → Project** e importa a pasta/repositório.
3. Framework Preset: **Other**. Build Command: vazio.
   Output Directory: a pasta `app/` (ou a raiz, se ela for a raiz).
4. **Deploy** → endereço `https://...vercel.app`.

### Opção C — GitHub Pages
1. Cria conta gratuita em github.com e um repositório novo
   (público no plano gratuito).
2. Sobe os arquivos desta pasta pra raiz do repositório
   (botão **Add file → Upload files**).
3. **Settings → Pages → Branch: main / (root) → Save**.
4. Endereço: `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

> ⚠️ Quem tiver o link abre o app. Isso é o plano (mandar pra
> Gisele e, depois, pros criadores), mas os dados de cada um
> ficam no celular de cada um enquanto o banco não estiver
> ligado com login. Não coloque senha nem dado sensível no app.

## Passo 2 — Instalar no celular

Com o link na mão, manda pra Gisele no WhatsApp e:

- **Android (Chrome):** abre o link → botão **Instalar** dentro
  do app, ou menu **⋮ → Adicionar à tela inicial / Instalar app**.
- **iPhone (Safari):** abre o link → botão **Compartilhar** →
  **Adicionar à Tela de Início**.

Vira um ícone do robô na tela inicial, abre em tela cheia e
funciona offline depois da primeira abertura.

## Passo 3 — Banco gratuito pra sincronizar (Supabase, opcional)

Só é preciso quando quiserem os dados da Gisele salvos fora do
celular dela / iguais em dois aparelhos:

1. Cria conta gratuita em supabase.com → **New project**
   (plano Free; guarda a senha do banco que ele pede).
2. No projeto: **SQL Editor** → cola o conteúdo de
   `supabase-schema.sql` → **Run**.
3. **Settings → API**: copia a **Project URL** e a chave
   **anon public**.
4. Cola as duas em `config.js` (`supabaseUrl` e
   `supabaseAnonKey`) e republica a pasta (Passo 1, item 4).
5. No app, aba ✅ Live → **Testar sincronização**.

> 🔒 **Leia antes de abrir acesso:** a anon key é pública. O
> schema vem fechado (RLS ligado, sem política pública), então
> a sincronização só passa a gravar depois de ligarem o login
> (Supabase Auth) com política por usuário — o SQL já traz o
> exemplo comentado. Não libere leitura/escrita pública pra
> "funcionar logo": qualquer um com o link poderia ler/apagar
> os dados. E **nunca** cole a chave `service_role` no app.
> Antes de cobrar valor simbólico de terceiros, esse login é
> obrigatório — fazemos juntos nessa etapa.

## Testar no computador (antes de publicar)

```bash
cd ~/workspace/meu-agente/app
python3 -m http.server 8765
# abre http://localhost:8765 no navegador
```

## Atualizar o app depois

Mexeu em qualquer arquivo? Sobe a versão do cache em `sw.js`
(`zero-v1` → `zero-v2`) e republica a pasta. Quem já instalou
recebe a versão nova na próxima abertura com internet.

## O que falta (decisões/contas do Dricão)

1. Escolher a casa gratuita e criar a conta (Netlify é a mais
   rápida) — publicar é só arrastar esta pasta.
2. Mandar o link pra Gisele e instalar nos dois celulares.
3. Quando quiser sincronizar de verdade: criar o projeto
   gratuito no Supabase e colar as chaves em `config.js`
   (com o login, antes de cobrar de terceiros).

## Editor de vídeo 🎬

Tela **Editor** no menu: escolhe vídeo do aparelho, início/fim do corte,
estilo (vertical 9:16 com fundo espelho/desfocado, vertical preenchido ou
formato original), gancho de texto nos primeiros ~3,5s e chamada final de
seguir nos últimos 3s. Processa **no navegador** com ffmpeg.wasm (CDN,
carregado só ao apertar "Editar", ~30 MB na 1ª vez — usar Wi-Fi). O vídeo
nunca sai do aparelho; saída MP4 720×1280 pronta pra baixar.

Limitações reais: celular fraco demora (corte de 45s pode levar minutos) e
vídeo muito pesado (>200 MB) pode travar por memória — prefere trecho curto.
Sem internet na 1ª vez o editor não baixa. iPhone antigo pode ser mais lento.

## Ditado por voz 🎤

Botões de microfone nas telas Título+legenda, Editor e Ideias, usando o
reconhecimento de fala gratuito do navegador (Web Speech API, pt-BR).
No editor dá pra comandar falando: "gancho ...", "chamada ...",
"começa em 10 segundos", "termina em 45" (aceita número falado e
"um minuto"/"meio minuto") e "edita".

Limitações reais:
- Precisa de permissão de microfone e, no Chrome, de internet (o áudio
  vai pro serviço de voz do Google pra virar texto).
- iPhone/Safari: suporte limitado ou inexistente — o app avisa e desliga
  os botões; nesse caso usa o microfone do teclado.
- Uma frase por vez: toca, fala, ele escreve/executa.

