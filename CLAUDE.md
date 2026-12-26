# Catálogo de jogos de tabuleiro — instruções de manutenção

Responda sempre em **português do Brasil**. Este repositório é o site do catálogo de jogos do grupo, publicado pelo GitHub Pages a partir da branch `main` (`https://jntsdm.github.io/catalogo-jogos/`). Todo commit na `main` vai ao ar em ~1 minuto.

## 0. Regras de ouro

1. **O repositório é a verdade.** Antes de mexer, faça `git pull` (ou clone novo). Nunca reconstrua dados de memória nem invente dados.
2. Edite dados **só pelo `ferramentas/catalogo.py`** (seção 5). Nunca coloque imagem em base64 no JSON nem no HTML.
3. **Toda imagem é comprimida** com `salvar_imagem()` (máx. 450 px, JPEG ~14–50 KB). Se perguntarem "comprimiu?", responda com o tamanho real em KB.
4. Nunca escreva no chat nem em arquivos a chave do editor nem a URL completa da planilha/Apps Script, a menos que o dono peça.
5. Se parte de uma foto de regras estiver **ilegível, cortada ou faltando**, avise antes de adicionar e diga qual parte.
6. Não mude nada que não foi pedido (layout, textos, outros jogos).
7. Ao terminar: commit com mensagem em português descrevendo a mudança, `push` para a `main` e diga em 1–2 frases o que mudou + o próximo passo real (ex.: "clique em Enviar pesos para a planilha"). Não recapitule os passos.

## 1. Estrutura

```
index.html            código do site (HTML + CSS + JS), sem dados (~100 KB)
dados/catalogo.json   {"games": [...], "wishlist": [...], "voted": [...], "config": {"voteBudget": 8, "nightPoints": 8}, "votedResult": {...}, "secretAudios": [...], "ratings": {...}}
img/<id>-<hash>.jpg   fotos comprimidas; o hash (8 hex do SHA-256) muda quando a foto muda
sons/                 áudios do dono usados pelo site (MP3 comprimido)
ferramentas/catalogo.py  funções para editar dados e imagens
android/               app Android que só abre o site (Custom Tab do Chrome); ícone em android/res, chave de assinatura android/release.keystore (não trocar, senão o celular não atualiza)
app/catalogo-jogos.apk APK gerado sozinho pelo GitHub Actions (.github/workflows/apk.yml) a cada mudança em android/; baixa em <site>/app/catalogo-jogos.apk; se falhar, o log vai para app/erro-build.txt
ferramentas/votacao-apps-script.gs  código do Apps Script da planilha (com a chave TROCADA por um marcador; a real fica só no script do dono)
```

O site lê `dados/catalogo.json` ao abrir e carrega as fotos só quando aparecem na tela. Abrir o `index.html` direto do computador (duplo clique) não funciona: use o link do site ou `python3 -m http.server`.

- **Modo espectador:** abertura normal.
- **Modo editor:** `?editor=CHAVE`. A chave **não** está no código; ela só é conferida pela planilha ao enviar pesos (`CHAVE_EDITOR` no Apps Script). Os botões de edição aparecem para qualquer valor, mas **gravar** exige um token do GitHub guardado no navegador (seção 8).
- Abas (nesta ordem): Catálogo, Votação, Votados da vez, Lista de desejos, Sorteador, Roleta, Bombônus.
- Link direto: `?aba=catalogo|votacao|votados|desejos|sorteador|roleta|bombonus` (ou `#hash`). Combina com o editor.
- **Busca por voz:** botão 🎤 dentro das buscas do Catálogo, Lista de desejos e Bombônus (`.mic-btn`, `toggleVoice`). Ligado, ouve continuamente (Web Speech API, pt-BR; religa sozinho quando o navegador corta; desliga ao sair da página) e só reage a "abrir/abre <jogo>": no Catálogo (ou outra aba) abre as regras; nos Desejos/Bombônus rola até o item e destaca (`.voice-flash`). Nome aproximado aceito (`findByVoice`/`voiceScore`: nome sem editora, números por extenso em pt e en → dígitos; nota = maior entre escrita, "chave de som" `phonKey` e esqueleto de consoantes `skelKey`, para nomes em inglês ditos/transcritos em pt-BR; aceita ≥ 0,55; testa as até 5 alternativas do reconhecedor). O reconhecedor é um só idioma (pt-BR); nomes em inglês dependem desse casamento por som. Atalho **Disney Coup**: "abrir disney cupe/cupi/cup + 1…5" vai direto no jogo cujo nome tem "Disney Coup" e "Edição N" (`findDisneyCoup`); por isso, ao adicionar novas edições, manter o padrão de nome "Disney Coup: <subtítulo> — Edição N". Edição que ainda não existe mostra "Disney Coup N ainda não está aqui". Apelidos fixos em `VOICE_SHORTCUTS` (regex no texto normalizado → id do jogo), ex.: "uno no/nou merci/murci" → UNO Show 'Em No Mercy, "de baidingui ofi iazek" → The Binding of Isaac: Four Souls; para um apelido novo, acrescentar ali. Ignora o que ouvir enquanto a voz do Sorteador fala. Não aparece em navegadores sem suporte (ex.: Firefox).
- **Votação em lista ou cartas:** botões ☰ / ▦ acima da lista da Votação (`.view-toggle`, `voteView`, lembrado em `catalogo-votacao-visual`). Cartas = grade compacta (`.vote-list.cards`, `.vote-card` é um botão com `data-vote-id`: tocar vota/desvota; ✓ verde e "Votado" quando escolhido; esmaecido se não cabe nos pontos). A nota (`ratingText`: "8,3⭐️", "10⭐️" ou "0⭐️"; nunca "/10" nem ",0") aparece na lista embaixo dos pts (`.vote-meta`/`.vote-rating`) e nas cartas ao lado dos pts ("⚖️ 2 pts · 0⭐️").
- **Avaliações (1 a 10 estrelas):** no fim das regras de cada jogo (Catálogo e pop-up dos Votados) há a caixa "⭐ Avaliar este jogo" (`rateBoxHtml`, `.rate-box`; no topo, embaixo do "fechar ✕", o botão "⭐ avaliar" (`data-rate-jump`) desliza até a caixa e a destaca; cliques tratados por delegação no `document`, por isso funciona também na cópia do pop-up). Nome vem do campo da votação; envia `{acao:'avaliar', nome, jogo, nota, aparelho}` para a planilha (aba **Avaliações**). A nota da pessoa fica lembrada no aparelho (`catalogo-minhas-notas`). A nota aparece sempre no cartão, embaixo do nome (`ratingBadge`: "8,3⭐️ (3)", "10⭐️ (1)"; sem avaliações "0⭐️"; `fmtAvg` tira o ",0"); no celular o cartão é coluna flex com bordas justas (foto colada no topo, nota `.rb-wrap` presa no fundo com `margin-top:auto`) e na caixa, a partir de `ratings` no JSON, que o editor atualiza com **⭐ Buscar estrelas da planilha** (aba Votação; `loadSheetRatings`, GET `?tipo=avaliacoes`) e depois **Salvar no GitHub**.
- **Ordenação do Catálogo:** Recentes, Ordem alfabética e **Melhores avaliados** (`setSortMode('rated')`, `getSortedGames`: maior média, empate → mais avaliações; sem avaliação no fim em ordem alfabética).
- **Filtro de categorias:** começa com "Todos" + "▾ Ver todas categorias". Ao tocar numa categoria a lista recolhe e o botão dela fica no lugar do "Todos" (`.filter-chip-sel`, com ⓧ vermelho no canto); tocar nele tira o filtro e volta o "Todos" (`renderFilters`, `setCategoryFilter`).
- **Confirmação do voto:** quando o envio dá certo, aparece por 3 s um pop-up (`showVoteConfirm`, `.vote-confirm`) com ✓, nome, quantidade de jogos e pontos e os jogos votados em cartinhas; barra de tempo embaixo; tocar fecha antes.
- **Zoom da grade:** botões − / + acima da grade do Catálogo e da Lista de desejos (`.zoom-ctrl`, `zoomGrid`) mudam quantos cartões por linha: celular 2 (normal) a 5, tela grande 2 a 8; lembrado por aba no navegador (`catalogo-colunas-catalogo`/`-desejos`), aplicado por `html[data-cat-cols]`/`[data-wish-cols]` + `--cat-cols`/`--wish-cols`; com 2 por linha o cartão é idêntico ao normal; de 3 para cima encolhem foto (78cqw de altura) e texto por container query (`cqw`); a troca anima com FLIP (translate+scale) mantendo no lugar o cartão do topo da tela.
- **Votados da vez em círculo:** cada jogo é um círculo numa órbita em volta do centro (`.voted-orbit`, `renderVoted`); tamanho `d` e raio calculados pelo número de jogos (quanto mais jogos, menores; com até 4 jogos os círculos ficam menores para caber o nome no centro). O centro (`.voted-center`) mostra 🏆, o nome do jogo em destaque e "N jogos escolhidos"; o destaque passa sozinho de um jogo para o outro a cada 2,2 s (`votedCycleTimer`, `.is-current`). Tocar num círculo abre as regras ali mesmo num pop-up (`openVotedPopup`/`closeVotedPopup`, `.voted-popup`: cópia do painel `.rules` do jogo, nasce do círculo tocado), sem ir para o Catálogo; fecha pelos botões "fechar ✕" do topo e do fim, tocando fora, Esc ou o voltar do celular (usa `history.pushState`).
- **Modo escuro:** botão 🌙/☀️ no canto superior esquerdo (lembrado no navegador; padrão claro). As cores ficam nas variáveis CSS de `:root` e são trocadas em `html[data-theme="dark"]`; ao criar estilos novos, use as variáveis (`--paper`, `--ink`, `--field`, `rgba(var(--shade),…)`) em vez de cores fixas.
- **Regras de um jogo:** ao tocar num card, o painel (`.rules`, criado em `#detail`) é movido para dentro de `#grid`, no início da linha do card (`grid-column: 1 / -1`), e o card some (`.is-expanded`) — a foto aparece uma vez só; os outros jogos daquela linha descem para baixo do painel; ao fechar (botão no topo ou no fim, ou tocar no card de novo) ele volta para `#detail` e a lista volta exatamente para a posição de antes de tocar no jogo (`panel._restore`; `toggleRules`/`closeRules`). Abrir e fechar têm animação só com `clip-path` e `opacity` (60 fps, sem layout por quadro): o painel nasce recortado no formato do card e o recorte cresce; ao fechar pelo botão de cima ou tocando no card, o recorte (calculado na tela a cada quadro, com a página deslizando de volta se preciso) encolhe até o lugar onde o card estava antes de abrir, com uma cópia do card (`.card-snapshot`) aparecendo/sumindo por cima; pelo botão fechar do **fim** das regras (`closeRules(id, 'fade')`), em vez disso as regras somem num fade rápido, a lista volta à posição por trás e o card pequeno aparece com fade. Tudo desligado se o aparelho pedir menos movimento (`prefers-reduced-motion`).
- **Tema de Natal:** de 17 a 26 de dezembro (data do aparelho), o tema padrão vira natalino: script no `<head>` põe `html[data-season="natal"]` (sem piscar), CSS só vale sem `data-palette` (as cores dos pontinhos continuam por cima). Fundo creme/verde-pinheiro no escuro, título e botões cheios vermelhos (`--xmas-red`), bordas verdes, pisca-pisca acima do título (`.xmas-lights`) e neve caindo (`.xmas-snow`, some se escolher uma cor; desligada com `prefers-reduced-motion`). Dia 27 volta ao normal sozinho. `?natal=1` força para testar, `?natal=0` desliga.
- **Temas secretos:** tocar num dos 4 pontinhos coloridos do topo (`.suit-row .pip`) tinge o site de vermelho, verde, amarelo ou azul, com versão clara e escura (`html[data-palette=...]`); tocar de novo no mesmo volta ao original. Tocar em **dois** ao mesmo tempo (ou um logo após o outro, < 0,45 s) ativa a mistura das duas cores como tinta (vermelho+azul=roxo, vermelho+amarelo=laranja, amarelo+azul=verde, vermelho+verde=marrom, verde+amarelo=verde-limão, verde+azul=azul-petróleo; ex.: `data-palette="crimson-indigo"`), com claro e escuro. Todas as cores (simples e misturas) seguem a mesma receita de tom forte em HSL (mesma saturação/luminosidade por papel: fundo, cartão, texto, borda), mudando só o matiz e uma "força" por cor (marrom mais apagado). **Arco-íris** (o mais secreto): tocar nos 4 pontinhos em até 1,5 s (qualquer ordem, ou 4 dedos) → `data-palette="rainbow"`: rastro de arco-íris animado estilo Nyan Cat no topo (`.rainbow-trail`), título, aba ativa, botões cheios (`.btn` não-ghost, chips ativos; o vermelho "Zerar" continua vermelho) e o título e os nomes dos jogos dos Votados da vez (`.voted-title`, `.voted-name`) com degradê animado, bordas arco-íris nos cartões do catálogo e da lista de desejos; no escuro, fundo azul-noite com estrelinhas. Na **Roleta** do arco-íris: fatias percorrem o arco-íris (`hsl` por índice), borda em degradê cônico que gira junto, halo colorido solto atrás (`.roleta-halo i`; gira só o ângulo do degradê via `@property --halo-a`, nunca `transform: rotate` no elemento, que muda a largura da página e faz o aviso tremer; `html{overflow-x:clip}` impede rolagem lateral) que acelera e brilha durante o giro (`.spinning`) e explosão de confete ao parar (`rainbowBurst()`). Ao ligar o arco-íris, 50% de chance (`rainbowSpecialChance`) de tocar `sons/arco-iris.mp3` (áudio do dono, ~1,6 s) no lugar da fanfarra 8-bit; para ao desligar o som ou trocar de tema. Lembrado no navegador (`catalogo-paleta`).
- **Áudios secretos no título:** cada letra de "Coleção de Jogos" é um `<span class="t-letter" data-n>` (C=1 o=2 l=3 e=4 ç=5 ã=6 o=7 d=8 e=9 J=10 o=11 g=12 o=13 s=14). Tocar numa letra toca o áudio da lista `SECRET_AUDIOS` (vem de `secretAudios` no JSON) se o tema atual combinar; a letra dá um pulinho só quando há áudio. Respeita o botão de som. **Aba secreta** (`#secretSection`, `openSecretTab`): no tema padrão (sem cor), tocar nas letras G-E-L-A-D-O em sequência (acentos ignorados, até 4 s entre toques; `SECRET_WORD`) abre a aba, sem nenhum efeito visual; não tem botão nas abas nem `?aba=`. Lista todos os áudios (palavra com a letra destacada, tema, claro/escuro, ▶ tocar). No modo editor tem CRUD (`saveSecretAudio`, editar, apagar; o arquivo é comprimido no próprio navegador para MP3 96 kbps (`compressAudioFile`, lamejs 1.2.1 do jsDelivr carregado só na hora; se falhar ou não diminuir, vai o original), até 1,5 MB depois de comprimido, guardado como `data:` até o **Salvar no GitHub**, que envia para `sons/secreto-<tema>-<letra>-<hash>.<ext>` e apaga os `sons/secreto-*` que saíram da lista). Pelo chat: comprimir o MP3 (96 kbps) em `sons/secreto-<tema>-<letra>.mp3` e acrescentar em `secretAudios` com `catalogo.py`.
- **Aba secreta Isaac: Four Souls** (`#isaacSection`, `openIsaacTab`): mesma regra da aba dos áudios (tema padrão, sem efeito visual), sequência J-S-A-A-C no título (J=10, s=14, ã=6 duas vezes, C=1 ou ç=5). Sequências ficam em `SECRET_WORDS` (palavra normalizada → função). Tem a **roleta de personagens** (`renderIsaac`, `spinIsaac`, `isaacState`; reaproveita `drawRoleta(rot, canvas, pool)`): escolhe 1–4 jogadores (lembrado em `catalogo-isaac-jogadores`) e a roleta gira uma vez por jogador; quem saiu some da roleta até o fim daquela rodada, e o resultado aparece em "Jogador N: personagem". Modo **🃏 Draft** (`isaacState.mode`, lembrado em `catalogo-isaac-modo`): gira 2 vezes por jogador (todas as cartas diferentes) e cada jogador toca no personagem que quer entre os 2 (`pickIsaacDraft`; tocar de novo desfaz; o outro fica riscado). A lista vem de `isaacCharacters` no JSON (seção 2).
- **Roleta:** quando o aviso "Sorteado" (`#roletaPopup`) some (sozinho em 2 s ou ao tocar), a tela desce suave até o cartão do resultado (`scrollToRoletaResult`), só se ainda estiver na aba Roleta e nunca subindo a tela.
- **Sons** (8-bit, gerados pelo navegador com Web Audio, sem arquivos): tique e fanfarra na Roleta, rufar de tambor no Sorteador (atrasa o resultado em 1,4 s), "plim" ao marcar/desmarcar e som de confirmação/erro ao enviar voto, fanfarra ao abrir Votados da vez. Botão flutuante 🔊/🔇 (lembrado no navegador; padrão ligado). Funções `SFX`/`playSfx()` no `index.html`. **Sons especiais da Roleta** (arquivos do dono em `sons/`, MP3 96 kbps): em 10% dos giros (`roletaSpecialChance`) toca `sons/roleta-giro.mp3` (6 s) no lugar do tique e `sons/roleta-resultado.mp3` (~14 s, inteiro) no lugar da fanfarra; carregados ao abrir a aba Roleta (`loadRoletaSpecial`), param ao desligar o som ou girar de novo. **Anúncio dos times por voz** (Sorteador): depois do rufar, a voz pt-BR do próprio aparelho (`speechSynthesis`, `pickPtVoice` prefere vozes naturais/neurais) lê "Time 1: Kayo e Jônatas…" (no texto falado a palavra vai escrita "Tími", para não sair com pronúncia de inglês) e destaca o card do time sendo lido (`.speaking`); `speechUnlock()` no toque para funcionar no iPhone; para ao desligar o som ou sortear de novo. Se o dono não gostar da voz do aparelho, o plano B é gravar os nomes do grupo com IA (Kokoro etc.) em `sons/` e usar a voz do aparelho só para nomes desconhecidos (precisa liberar huggingface.co).

## 2. Modelo de dados (`dados/catalogo.json`)

### Jogo (`games`; a ordem do array = ordem de adição, o mais novo no fim)
| Campo | Regra |
|---|---|
| `id` | slug minúsculo, sem acento, com hífens. Único. **Não mudar depois** (votação usa o id). |
| `name` | nome oficial como na caixa |
| `category` | categorias PT-BR separadas por vírgula, estilo BoardGameGeek traduzido. **Ignorar "Família".** Reaproveitar nomes já usados. |
| `color` | `crimson, forest, ochre, indigo, rosa, laranja, preto, branco, marrom, bege, roxo, cinza` (combinar com a caixa) |
| `chips` | `"👥 2–4 jogadores"`, `"⏱️ 30 min"`, `"🎯 8+"`, opcional `"📦 N cartas"`, `"🎨 designer"` |
| `thumb` | `img/...jpg` gerado por `salvar_imagem()` |
| `rules` | markdown-lite (seção 4) |
| `expansionName` / `expansionThumb` | opcionais, só para expansão incorporada (`id` da imagem: `<id>-expansao`) |
| `weight` | número ≥ 1 (seção 6) |
| `bombonus` | regra especial do Bombônus; padrão `"—"` (seção 7) |

### Desejo (`wishlist`)
`{"id": "slug-desejo", "name": "...", "thumb": "img/..."}`; o id termina em `-desejo`.

### Configuração (`config`)
`voteBudget` = pontos por votante (padrão 8); `nightPoints` = "Pontos da noite" usados em "Marcar como Votados da vez". O editor muda nos campos da apuração (aba Votação) e grava com **Salvar no GitHub**; `voteBudget` também vai para a planilha em **Enviar pesos para a planilha**.

### Resultado da votação (`votedResult`, opcional)
`{"date": "AAAA-MM-DD", "voters": N, "nightPoints": N, "ranking": [{"id", "votes", "weight", "fits", "voters": ["nome", ...]}]}`. Gravado pelo botão "Marcar como Votados da vez" (junto com `voted`) e publicado com **Salvar no GitHub**; mostrado embaixo do círculo nos Votados da vez (`renderVotedResult`: 🥇🥈🥉/4º…, jogo, votos, peso, quem votou; "ficou de fora" esmaecido; tocar abre o pop-up). `voters` só vem se o Apps Script devolver `nomes` por jogo (versão de dez/2026). Ids que não existem mais são ignorados na tela.

### Áudios secretos (`secretAudios`)
Lista de `{"tema": "padrao"|cor|mistura|"rainbow", "modo"?: "claro"|"escuro", "letra": 1–14, "arquivo": "sons/...", "nome"?: "..."}`. Sem `modo` = claro e escuro. Validada por `catalogo.py` (arquivo precisa existir).

### Avaliações (`ratings`, opcional)
`{"<id do jogo>": {"avg": 8.33, "count": 3}}` — média (1–10) e número de notas, copiados da aba Avaliações pelo botão "Buscar estrelas da planilha". Validado por `catalogo.py` (id precisa existir).

### Personagens do Isaac (`isaacCharacters`)
Lista de `{"nome": "Isaac", "versoes"?: ["Isaac", "Isaac Tainted", ...]}` usada pela roleta da aba secreta do Isaac. Sem `versoes` = uma versão só (o próprio nome); com `versoes`, depois de sair o personagem, sorteia uma delas (o personagem continua contando como um só para não repetir). Cada entrada é uma carta: nomes podem repetir (há 3 cartas "Éden"), e o "sem repetir na rodada" vale por carta (índice), então dois jogadores podem tirar Éden. Nomes em português, lista passada pelo dono (34 cartas). Validado por `catalogo.py`.

### Votados da vez (`voted`)
Lista de ids de `games`, qualquer quantidade (inclusive 0), sem repetir, na ordem pedida.

## 3. Fluxos de trabalho

### 3.1 Adicionar jogo novo (fotos da caixa + regras, ou nome/link)
1. Leia **todas** as fotos e transcreva as regras **completas e fiéis**. Se a fonte for um livro grande e o dono avisar, espere todas as fotos.
2. Avise sobre partes ilegíveis **antes** de adicionar.
3. Pesquise na web o que faltar (jogadores, tempo, idade, designer, categorias).
4. Confira se o jogo **já está na lista de desejos** (se estiver, é promoção, 3.3).
5. Escolha `color`, `chips`, `category`.
6. `thumb = salvar_imagem(foto, id)`.
7. Defina o **peso** (seção 6) e explique o porquê em 1 linha. `bombonus = "—"`.
8. Adicione no fim de `games` e `salvar(cat)`. O jogo aparece sozinho em Catálogo, Votação, Bombônus, Sorteador e Roleta.
9. Lembre o dono de clicar em **"Enviar pesos para a planilha"** no modo editor (o Apps Script não precisa mudar).

### 3.2 Adicionar à lista de desejos
Foto (ou nome) → `salvar_imagem(foto, "slug-desejo")` → adicionar em `wishlist`. Pode ser vários. Não duplicar.

### 3.3 Mover da lista de desejos para a coleção
Reaproveitar o `thumb` do desejo (ou comprimir foto nova melhor), criar o jogo completo como em 3.1 (se pedirem "mesmas regras de X", reutilizar regras/chips de X ajustando o que muda) e **remover o item de `wishlist`**. `salvar()` apaga sozinho imagens que ficaram sem uso.
O site (modo editor) também promove desejos, mas cria o jogo com peso 1 e dados mínimos; prefira o chat para regras completas.

### 3.4 Variações/versões do mesmo jogo
Decidir com o dono: **jogo separado** (caixa independente, jogável sozinha; padrão) ou **expansão** (`expansionName` + `expansionThumb` no jogo base, quando exige o base).

### 3.5 Trocar imagem
`item["thumb"] = salvar_imagem(foto_nova, item["id"])` → `salvar(cat)`. A imagem antiga é apagada sozinha.

### 3.6 Editar / renomear / excluir
- Editar campos à vontade; **não mudar o `id`**. Se for inevitável, atualizar `voted` e avisar que votos antigos na planilha com o id velho deixam de valer.
- Excluir: remover de `games` e de `voted`. Avisar se estava na planilha.
- Voltar para desejos: criar item em `wishlist` reaproveitando o `thumb` e remover de `games`/`voted`.

### 3.7 Votados da vez
- **Pelo chat:** alterar `voted` (ids válidos, sem repetir, ordem pedida).
- **Pelo site:** botão "Selecionar votados" ou, na Votação, "Marcar como Votados da vez" (usa o campo "Pontos da noite", padrão 8, do mais votado ao menos votado enquanto couber). Depois, **Salvar no GitHub**.

### 3.8 Ajustar pesos
Alterar `weight` e lembrar de **"Enviar pesos para a planilha"**.

### 3.9 Regra do Bombônus
Preencher `bombonus` com texto curto e claro; sem regra = `"—"`. Regras criadas pelo Claude (sugeridas no chat e aprovadas pelo dono) terminam com `*` depois do 🍬 (ex.: `-> +1🍬*`), para o dono saber quais vieram daqui; sempre mostrar a proposta no chat e esperar o ok antes de publicar.

### 3.10 Orçamento de votação
Fica em `config.voteBudget` (JSON) e é aplicado na planilha pelo botão "Enviar pesos para a planilha" (o Apps Script guarda em ScriptProperties `MAX_PONTOS`; a constante `MAX_PONTOS` do script é só o padrão). Não precisa mais reimplantar o script para mudar. Os textos do site usam `.vote-budget-text`.

### 3.11 Interface / textos
Editar o `index.html` com cuidado (ferramenta de edição de texto, nunca regex no arquivo inteiro). Testar (seção 10).

### 3.12 Função nova não listada
Antes de fazer, analisar o impacto em: JSON, `index.html` (render, modal do editor, `saveToGithub`), Votação, Bombônus, Apps Script e planilha; dizer ao dono o que precisa ser reimplantado.

## 4. Markdown-lite das regras (`rules`)

O renderizador `mdToHtml` aceita **somente**: `## Título` (h4), `### Subtítulo` (h5), `- item`, `1. item`, `> destaque`, `**negrito**`, `*itálico*`; linhas seguidas viram um parágrafo, linha em branco separa. **Não** suporta listas aninhadas, tabelas, imagens, links nem HTML. Um "(*)" solto é preservado. Estrutura sugerida: `## Objetivo`, `## Preparação`, `## Como jogar`, `## Fim do jogo`, `## Variações/observações`.

## 5. Editando dados (Python)

```python
import sys; sys.path.insert(0, "ferramentas")
from catalogo import carregar, salvar, salvar_imagem
cat = carregar()
cat["games"].append({
  "id": "novo-jogo", "name": "Novo Jogo", "category": "Cartas, Festa", "color": "indigo",
  "chips": ["👥 2–6 jogadores", "⏱️ 20 min", "🎯 8+"],
  "thumb": salvar_imagem("/caminho/foto.jpg", "novo-jogo"),
  "rules": "## Objetivo\n...", "weight": 1, "bombonus": "—"})
salvar(cat)   # valida (ids únicos, pesos, voted, imagens existem) e apaga imagens sem uso
```

Depois: `git add -A && git commit -m "..." && git push`.

## 6. Pesos (votação)

Cada votante tem **8 pontos**; cada jogo custa seu peso. **1 ponto ≈ 30 min**, contando explicar e montar.

| Peso | Perfil |
|---|---|
| 1 | até ~30 min, regras fáceis (UNO, Dobble, The Mind…) |
| 2 | 45–60 min ou regras mais longas (Azul, Trial by Trolley…) |
| 3 | 75–90 min ou pesado (Ticket to Ride, Four Souls…) |
| 4 | 2 h+ (Banco Imobiliário Disney) |

Ao adicionar jogo, atribua o peso e explique em 1 linha; o dono pode ajustar. Os pesos atuais estão no JSON (não mantenha lista aqui).

## 7. Aba Bombônus

Cada jogo pode ter uma condição que dá **1 bombom extra** (inspirada na "alma bônus" de Four Souls). Premiação exibida na aba (manter): **1º lugar 3 bombons, 2º lugar 2, demais 1**; o bombônus é extra.

## 8. Salvar pelo site (modo editor)

Botão **💾 Salvar no GitHub**: envia fotos novas como arquivos, grava `dados/catalogo.json`, apaga fotos sem uso, tudo em **um commit** na `main`. Requer um **token fine-grained** do GitHub (Settings → Developer settings → Fine-grained tokens → só o repositório `catalogo-jogos` → permissão **Contents: Read and write**), colado no botão "token" e guardado só naquele navegador.
- No modo editor com token, a página lê o JSON direto da API (sempre a versão mais nova).
- Se o JSON mudou no GitHub depois que a página abriu (ex.: alteração feita pelo chat), o site **recusa** salvar e pede para recarregar, para não sobrescrever.
- Avisa ao sair da página com alterações não salvas.

## 9. Votação + planilha (Google Sheets + Apps Script)

- O site faz POST (`text/plain`) `{nome, jogos:[ids]}` na URL do Apps Script (`VOTE_API_URL` no `index.html`, termina em `/exec`). O voto cai na aba **Votos**; uma linha por nome (sem diferenciar maiúsculas), votar de novo substitui.
- Servidor: nome obrigatório; ids desconhecidos rejeitados; acima do limite de pontos rejeitado.
- **Código do aparelho:** o site manda `aparelho` (código aleatório guardado no navegador, `catalogo-aparelho`, `deviceId()`), gravado na coluna F "Aparelho" da aba Votos. Regras no script: um aparelho vota com um nome só ("Este aparelho já votou como X"), e o voto de um nome só pode ser alterado pelo mesmo aparelho (votos antigos sem aparelho podem ser assumidos). Aba anônima/limpar dados gera código novo (não é à prova de fraude). Sem aviso na tela (o dono preferiu não mostrar). Se alguém trocar de celular, o organizador apaga a linha dele na planilha.
- **Avaliações:** `doPost` com `acao:'avaliar'` grava na aba **Avaliações** (Data | Nome | Jogo (id) | Jogo | Nota | Aparelho; criada sozinha). Uma nota por aparelho por jogo (mandar de novo substitui); um aparelho usa um nome só, valendo junto para Votos e Avaliações (`nomeDoAparelhoEm_` confere a outra aba); a nota de um nome só muda pelo mesmo aparelho; nota inteira 1–10; jogo precisa estar na aba Pesos. `doGet?tipo=avaliacoes` devolve `{avaliacoes:[{id, media, total}]}`.
- O `doGet` devolve o ranking com `nomes` (quem votou em cada jogo), usado no Resultado da votação.
- Abas: **Votos**, **Pesos** (alimentada por "Enviar pesos para a planilha": `{acao:'pesos', chave, jogos:[{id,nome,peso}]}`), **Ranking** (Jogo | Votos | Peso).
- Ranking: mais votos → menor soma dos horários → voto individual mais antigo → nome.
- Ferramentas do editor na Votação: campos **Pontos por votante** e **Pontos da noite**; botões Buscar votos da planilha, Marcar como Votados da vez, Enviar pesos para a planilha (manda também `maxPontos`) e **Zerar votos da planilha** (`{acao:'zerar', chave}` apaga as linhas da aba Votos, mantém o cabeçalho; pede confirmação).
- **Jogo novo não exige mexer no script**, só "Enviar pesos".
- Mudar critérios, colunas ou chave: alterar `ferramentas/votacao-apps-script.gs`, entregar ao dono (ele troca o marcador pela chave dele) e reimplantar: colar código → salvar → **Implantar → Gerenciar implantações → lápis → Versão: Nova versão → Implantar**. A URL não muda. Depois rodar `configurar` (1ª vez) e/ou `atualizarRanking`.
- O sandbox do Claude não alcança script.google.com: teste com mocks e diga ao dono o que conferir.

## 10. Testes antes do push

Servir localmente (`python3 -m http.server`) e abrir com Playwright headless:
- Sem erros de JS (falhas de fontes externas no sandbox são normais); contagem de jogos/desejos/votados igual ao JSON.
- Abas funcionam e abrem por `?aba=`.
- Jogo novo aparece em Catálogo, Votação (com peso) e Bombônus; regras sem `##`/`**` crus.
- Se mexeu no editor/salvamento: abrir com `?editor=x`, mockar `https://api.github.com/**` e conferir o commit gerado.
