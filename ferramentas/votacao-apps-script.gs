/**
 * Votação com peso — Apps Script (Google Sheets)
 * Recebe os votos do site, valida (nome obrigatório, limite de pontos, jogos existentes)
 * e guarda um voto por pessoa na aba "Votos". A aba "Pesos" define o peso de cada jogo.
 */

const MAX_PONTOS = 8;       // limite PADRÃO de pontos por votante; o site manda o valor atual junto com "Enviar pesos para a planilha"
const ABA_VOTOS = 'Votos';
const ABA_PESOS = 'Pesos';
const ABA_RANKING = 'Ranking';
const ABA_AVALIACOES = 'Avaliações';
const CHAVE_EDITOR = 'TROQUE-PELA-SUA-CHAVE'; // ⚠️ coloque aqui a SUA chave do modo editor (a mesma do link ?editor=...)

// Pesos iniciais (id, nome, peso). Depois de rodar configurar(), edite direto na aba "Pesos".
const PESOS_INICIAIS = [
 [
  "uno",
  "UNO",
  1
 ],
 [
  "uno-disney",
  "UNO Disney — Copag",
  1
 ],
 [
  "clue-suspeitos",
  "Clue: Suspeitos — Hasbro",
  1
 ],
 [
  "pictureka-cartas",
  "Pictureka! Jogo de Cartas — Hasbro",
  1
 ],
 [
  "dobble-spot-it",
  "Dobble — Spot it!",
  1
 ],
 [
  "uno-show-em-no-mercy",
  "UNO Show 'Em No Mercy",
  1
 ],
 [
  "uno-flip",
  "UNO Flip! — Mattel",
  1
 ],
 [
  "caiu-perdeu",
  "Caiu Perdeu",
  1
 ],
 [
  "disney-coup-artimanhas-ardilosas",
  "Disney Coup: Artimanhas Ardilosas — Edição 1",
  1
 ],
 [
  "exploding-kittens",
  "Exploding Kittens — Edição Original (Galápagos)",
  1
 ],
 [
  "stop-10-segundos",
  "Stop! 10 Segundos — Polibrinq",
  1
 ],
 [
  "equili-tetris",
  "Equili Tetris — Paki Toys",
  1
 ],
 [
  "tacta",
  "TACTA — Grok",
  1
 ],
 [
  "taco-gato-cabra-queijo-pizza",
  "Taco Gato Cabra Queijo Pizza — PaperGames",
  1
 ],
 [
  "thats-not-a-hat",
  "That's Not a Hat — Ravensburger",
  1
 ],
 [
  "cuca-legal-junior",
  "Cuca Legal Júnior — Pais & Filhos",
  2
 ],
 [
  "pinguim-numa-fria",
  "Pinguim numa Fria",
  1
 ],
 [
  "tapa-certo-animais",
  "Tapa Certo (Animais) — Estrela",
  1
 ],
 [
  "trio",
  "TRIO — Papergames",
  1
 ],
 [
  "banco-imobiliario-disney",
  "Banco Imobiliário Disney — Estrela",
  4
 ],
 [
  "liars-uno",
  "Liar's UNO — Mattel",
  1
 ],
 [
  "coco-o-jogo",
  "Cocô — O Jogo — Buró",
  1
 ],
 [
  "identidade-secreta",
  "Identidade Secreta — Grow",
  2
 ],
 [
  "scooby-doo-hotel-mal-assombrado",
  "Scooby-Doo! Hotel Mal-Assombrado",
  2
 ],
 [
  "perfil-8",
  "Perfil 8 — Grow",
  2
 ],
 [
  "four-souls",
  "The Binding of Isaac: Four Souls — 2ª Edição — Galápagos",
  3
 ],
 [
  "hitster",
  "Hitster — O Jogo Musical",
  1
 ],
 [
  "ito",
  "ito",
  1
 ],
 [
  "flip-7",
  "Flip 7",
  1
 ],
 [
  "ticket-to-ride",
  "Ticket to Ride",
  3
 ],
 [
  "azul",
  "Azul",
  2
 ],
 [
  "exploding-kittens-tabuleiro",
  "Exploding Kittens: O Jogo de Tabuleiro",
  1
 ],
 [
  "imagem-acao-2",
  "Imagem & Ação 2 — Grow",
  2
 ],
 [
  "the-mind",
  "The Mind — Asmodee",
  1
 ],
 [
  "perfil-express-filmes-series",
  "Perfil Express Filmes e Séries — Grow",
  1
 ],
 [
  "trial-by-trolley",
  "Trial by Trolley",
  2
 ],
 [
  "turma-da-monica-aventuras-no-limoeiro",
  "Turma da Mônica em Aventuras no Limoeiro — Asmodee",
  3
 ],
 [
  "hitster-lado-b",
  "Hitster Lado B — Asmodee",
  1
 ],
 [
  "hitster-verao",
  "Hitster Verão — Asmodee",
  1
 ]
];

/** Rode UMA vez: cria as abas "Votos" e "Pesos". */
function configurar() {
  const ss = SpreadsheetApp.getActive();
  let votos = ss.getSheetByName(ABA_VOTOS);
  if (!votos) {
    votos = ss.insertSheet(ABA_VOTOS);
    votos.appendRow(['Data', 'Nome', 'Pontos', 'Jogos (ids)', 'Jogos', 'Aparelho']);
    votos.setFrozenRows(1);
  }
  let pesos = ss.getSheetByName(ABA_PESOS);
  if (!pesos) {
    pesos = ss.insertSheet(ABA_PESOS);
    pesos.appendRow(['id', 'Jogo', 'Peso']);
    pesos.getRange(2, 1, PESOS_INICIAIS.length, 3).setValues(PESOS_INICIAIS);
    pesos.setFrozenRows(1);
  }
  abaAvaliacoes_();
  atualizarRanking();
}

/** Aba das avaliações (1 a 10 estrelas); criada sozinha na primeira nota. */
function abaAvaliacoes_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(ABA_AVALIACOES);
  if (!sh) {
    sh = ss.insertSheet(ABA_AVALIACOES);
    sh.appendRow(['Data', 'Nome', 'Jogo (id)', 'Jogo', 'Nota', 'Aparelho']);
    sh.setFrozenRows(1);
  }
  return sh;
}

/**
 * Recebe uma nota: {acao:'avaliar', nome, jogo, nota (1–10), aparelho}.
 * Uma nota por aparelho por jogo (mandar de novo substitui). Mesmas regras do voto:
 * um aparelho avalia com um nome só, e a nota de alguém só muda pelo mesmo aparelho.
 */
function avaliar_(dados) {
  const nome = String(dados.nome || '').trim().replace(/\s+/g, ' ');
  if (!nome) throw new Error('Informe seu nome.');
  const id = String(dados.jogo || '');
  const pesos = lerPesos_();
  if (!pesos[id]) throw new Error('A planilha ainda não conhece este jogo. Peça ao organizador para atualizar os pesos.');
  const nota = Number(dados.nota);
  if (!(nota >= 1 && nota <= 10 && Math.round(nota) === nota)) throw new Error('A nota precisa ser de 1 a 10.');
  const aparelho = String(dados.aparelho || '').trim().slice(0, 40);
  if (!aparelho) throw new Error('Não deu para identificar o aparelho. Recarregue a página.');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const nomeVoto = nomeDoAparelhoEm_(ABA_VOTOS, aparelho);
    if (nomeVoto && nomeVoto.toLowerCase() !== nome.toLowerCase()) {
      throw new Error('Este aparelho já votou como ' + nomeVoto + '. Use o nome ' + nomeVoto + ' para avaliar.');
    }
    const sh = abaAvaliacoes_();
    const linhas = sh.getDataRange().getValues();
    let alvo = -1;
    for (let i = 1; i < linhas.length; i++) {
      const nomeLinha = String(linhas[i][1]).trim();
      const jogoLinha = String(linhas[i][2]);
      const aparelhoLinha = String(linhas[i][5] || '').trim();
      if (aparelhoLinha === aparelho && nomeLinha.toLowerCase() !== nome.toLowerCase()) {
        throw new Error('Este aparelho já avaliou como ' + nomeLinha + '. Use o nome ' + nomeLinha + '.');
      }
      if (jogoLinha !== id) continue;
      if (aparelhoLinha === aparelho) alvo = i + 1;
      else if (nomeLinha.toLowerCase() === nome.toLowerCase()) {
        throw new Error(nomeLinha + ' já avaliou este jogo de outro aparelho. Só dá para mudar a nota pelo mesmo aparelho.');
      }
    }
    const linha = [new Date(), nome, id, pesos[id].nome, nota, aparelho];
    if (alvo > 0) sh.getRange(alvo, 1, 1, linha.length).setValues([linha]);
    else sh.appendRow(linha);
  } finally {
    lock.releaseLock();
  }
  return resposta_({ ok: true, nota: nota });
}

/**
 * Nome que este aparelho já usa na OUTRA aba (Votos ou Avaliações), para o aparelho ter um nome só
 * no voto e nas notas. Devolve '' se não achar.
 */
function nomeDoAparelhoEm_(aba, aparelho) {
  if (!aparelho) return '';
  const sh = SpreadsheetApp.getActive().getSheetByName(aba);
  if (!sh) return '';
  const linhas = sh.getDataRange().getValues();
  for (let i = 1; i < linhas.length; i++) {
    if (String(linhas[i][5] || '').trim() === aparelho) return String(linhas[i][1]).trim();
  }
  return '';
}

/** Média e quantidade de notas por jogo (para o botão "Buscar estrelas da planilha"). */
function listarAvaliacoes_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(ABA_AVALIACOES);
  const soma = {}, total = {};
  if (sh) {
    sh.getDataRange().getValues().slice(1).forEach(function (r) {
      const id = String(r[2]), n = Number(r[4]);
      if (!id || !(n >= 1 && n <= 10)) return;
      soma[id] = (soma[id] || 0) + n;
      total[id] = (total[id] || 0) + 1;
    });
  }
  const lista = Object.keys(total).map(function (id) { return { id: id, media: soma[id] / total[id], total: total[id] }; });
  return resposta_({ ok: true, avaliacoes: lista });
}

/** Menu "Votação" na planilha, para atualizar o ranking à mão (ex.: depois de apagar uma linha de teste). */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Votação').addItem('Atualizar ranking', 'atualizarRanking').addToUi();
}

/**
 * Calcula o ranking. Ordem:
 *  1) mais votos primeiro;
 *  2) em empate, quem tem a menor SOMA dos horários dos votos (ou seja, os votos mais cedo) fica em cima;
 *  3) ainda empatado: o voto mais antigo, depois o nome.
 * O horário de cada pessoa é o da última vez que ela enviou o voto (coluna "Data" da aba Votos).
 */
function calcularRanking_() {
  const pesos = lerPesos_();
  const linhas = SpreadsheetApp.getActive().getSheetByName(ABA_VOTOS).getDataRange().getValues().slice(1);
  const jogos = {};
  let votantes = 0;
  linhas.forEach(function (r) {
    if (!r[1]) return;
    votantes++;
    let t = r[0] instanceof Date ? r[0].getTime() : new Date(r[0]).getTime();
    if (isNaN(t)) t = Date.now();
    String(r[3]).split(',').map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (id) {
      const j = jogos[id] || (jogos[id] = { id: id, votos: 0, soma: 0, primeiro: Infinity, nomes: [] });
      j.votos++;
      j.nomes.push(String(r[1]).trim());
      j.soma += t;
      if (t < j.primeiro) j.primeiro = t;
    });
  });
  const lista = Object.keys(jogos).map(function (id) {
    const j = jogos[id];
    const p = pesos[id] || { nome: id, peso: 1 };
    return { id: id, nome: p.nome, peso: p.peso, votos: j.votos, soma: j.soma, primeiro: j.primeiro, nomes: j.nomes };
  });
  lista.sort(function (a, b) {
    return b.votos - a.votos || a.soma - b.soma || a.primeiro - b.primeiro || a.nome.localeCompare(b.nome);
  });
  return { votantes: votantes, lista: lista };
}

/**
 * Reescreve a aba "Ranking": jogos votados, do mais votado (em cima) ao menos votado (embaixo),
 * com a quantidade de votos e o peso de cada jogo nas colunas ao lado. Roda sozinha a cada voto novo.
 */
function atualizarRanking() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(ABA_RANKING) || ss.insertSheet(ABA_RANKING);
  const lista = calcularRanking_().lista;
  sh.clear();
  sh.getRange(1, 1, 1, 3).setValues([['Jogo', 'Votos', 'Peso']]).setFontWeight('bold');
  if (lista.length) {
    sh.getRange(2, 1, lista.length, 3).setValues(lista.map(function (x) { return [x.nome, x.votos, x.peso]; }));
  }
  sh.setFrozenRows(1);
  sh.setColumnWidth(1, 380);
}

/** Limite de pontos por votante: o último enviado pelo site (Enviar pesos), ou MAX_PONTOS se nunca foi enviado. */
function getMaxPontos_() {
  const v = Number(PropertiesService.getScriptProperties().getProperty('MAX_PONTOS'));
  return v > 0 ? v : MAX_PONTOS;
}

function lerPesos_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(ABA_PESOS);
  const mapa = {};
  sh.getDataRange().getValues().slice(1).forEach(function (r) {
    if (r[0]) mapa[String(r[0]).trim()] = { nome: String(r[1]), peso: Number(r[2]) > 0 ? Number(r[2]) : 1 };
  });
  return mapa;
}

function resposta_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Ação do modo editor: substitui a aba "Pesos" pela lista enviada pelo site. */
function atualizarPesos_(dados) {
  if (String(dados.chave || '') !== CHAVE_EDITOR) throw new Error('Chave do editor inválida.');
  if (Number(dados.maxPontos) > 0) {
    PropertiesService.getScriptProperties().setProperty('MAX_PONTOS', String(Math.round(Number(dados.maxPontos))));
  }
  const lista = (dados.jogos || []).filter(function (j) { return j && j.id; }).map(function (j) {
    return [String(j.id), String(j.nome || j.id), Number(j.peso) > 0 ? Number(j.peso) : 1];
  });
  if (!lista.length) throw new Error('Lista de jogos vazia.');
  const sh = SpreadsheetApp.getActive().getSheetByName(ABA_PESOS);
  sh.clear();
  sh.getRange(1, 1, 1, 3).setValues([['id', 'Jogo', 'Peso']]);
  sh.getRange(2, 1, lista.length, 3).setValues(lista);
  sh.setFrozenRows(1);
  atualizarRanking();
  return resposta_({ ok: true, jogos: lista.length, maxPontos: getMaxPontos_() });
}

/** Ação do modo editor: apaga todos os votos da aba "Votos" (mantém o cabeçalho) e zera o ranking. */
function zerarVotos_(dados) {
  if (String(dados.chave || '') !== CHAVE_EDITOR) throw new Error('Chave do editor inválida.');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(ABA_VOTOS);
    const total = Math.max(0, sh.getLastRow() - 1);
    if (total > 0) sh.deleteRows(2, total);
    atualizarRanking();
    return resposta_({ ok: true, apagados: total });
  } finally {
    lock.releaseLock();
  }
}

/** Recebe um voto: { nome: "Ana", jogos: ["azul", "uno"] } */
function doPost(e) {
  try {
    const dados = JSON.parse(e.postData.contents);
    if (dados.acao === 'pesos') return atualizarPesos_(dados);
    if (dados.acao === 'zerar') return zerarVotos_(dados);
    if (dados.acao === 'avaliar') return avaliar_(dados);
    const nome = String(dados.nome || '').trim().replace(/\s+/g, ' ');
    if (!nome) throw new Error('Informe seu nome.');

    const pesos = lerPesos_();
    const ids = Array.from(new Set((dados.jogos || []).map(String)));
    if (!ids.length) throw new Error('Escolha pelo menos um jogo.');
    if (ids.some(function (id) { return !pesos[id]; })) {
      throw new Error('Há jogos que a planilha ainda não conhece. Peça ao organizador para atualizar os pesos e recarregue a página.');
    }

    const pontos = ids.reduce(function (s, id) { return s + pesos[id].peso; }, 0);
    const maxPontos = getMaxPontos_();
    if (pontos > maxPontos) throw new Error('Voto acima de ' + maxPontos + ' pontos (' + pontos + ').');

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sh = SpreadsheetApp.getActive().getSheetByName(ABA_VOTOS);
      if (String(sh.getRange(1, 6).getValue()) !== 'Aparelho') sh.getRange(1, 6).setValue('Aparelho'); // planilhas antigas
      const linhas = sh.getDataRange().getValues();
      const aparelho = String(dados.aparelho || '').trim().slice(0, 40);
      const nomeNota = nomeDoAparelhoEm_(ABA_AVALIACOES, aparelho);
      if (nomeNota && nomeNota.toLowerCase() !== nome.toLowerCase()) {
        throw new Error('Este aparelho já avaliou jogos como ' + nomeNota + '. Use o nome ' + nomeNota + ' para votar.');
      }
      let alvo = -1; // mesma pessoa (ignora maiúsculas): o voto novo substitui o anterior
      for (let i = 1; i < linhas.length; i++) {
        const nomeLinha = String(linhas[i][1]).trim();
        const aparelhoLinha = String(linhas[i][5] || '').trim();
        if (nomeLinha.toLowerCase() === nome.toLowerCase()) {
          // só o mesmo aparelho pode mudar o voto de alguém (votos antigos, sem aparelho, podem ser assumidos)
          if (aparelhoLinha && aparelho && aparelhoLinha !== aparelho) {
            throw new Error('Já existe um voto de ' + nomeLinha + ' enviado de outro aparelho. Só dá para mudar esse voto pelo mesmo aparelho. Se for você em outro celular, peça ao organizador para apagar seu voto.');
          }
          alvo = i + 1;
        } else if (aparelho && aparelhoLinha === aparelho) {
          // um aparelho vota com um nome só
          throw new Error('Este aparelho já votou como ' + nomeLinha + '. Para mudar esse voto, envie de novo com o nome ' + nomeLinha + '.');
        }
      }
      const linha = [new Date(), nome, pontos, ids.join(','), ids.map(function (id) { return pesos[id].nome; }).join(' | '), aparelho];
      if (alvo > 0) sh.getRange(alvo, 1, 1, linha.length).setValues([linha]);
      else sh.appendRow(linha);
      try { atualizarRanking(); } catch (e) { /* o ranking não deve impedir o voto de ser gravado */ }
    } finally {
      lock.releaseLock();
    }
    return resposta_({ ok: true, pontos: pontos });
  } catch (err) {
    return resposta_({ ok: false, erro: String(err.message || err) });
  }
}

/** Devolve a apuração: votantes e ranking (já na ordem de desempate por horário). */
function doGet(e) {
  if (e && e.parameter && e.parameter.tipo === 'avaliacoes') return listarAvaliacoes_();
  const r = calcularRanking_();
  const ranking = r.lista.map(function (x) { return { id: x.id, nome: x.nome, votos: x.votos, peso: x.peso, nomes: x.nomes }; });
  return resposta_({ ok: true, maxPontos: getMaxPontos_(), votantes: r.votantes, ranking: ranking });
}
