/* View · área da equipa, separador "Resultados": eleição a decorrer e histórico com gráficos */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { ui } = TV;
  const { escapeHtml, number, percent } = TV.format;
  const { head, cardHead } = TV.blocks;
  const { barChart, columnChart, roundSummary } = TV.charts;
  const { resultRows, listRows } = TV.results;

  // Gráficos de uma volta: votos por candidato e, se houver listas com vários candidatos, votos por lista
  function roundCharts(e, r, variasVoltas) {
    const linhas = resultRows(r, e.candidatos);
    const listas = listRows(linhas);
    return `
      ${variasVoltas ? `<p class="eyebrow">${r.ronda === 2 ? "2.ª" : "1.ª"} VOLTA</p>` : ""}
      <div class="results-split grid-cols-1 lg:grid-cols-2">
        <div><h3>Votos por candidato</h3>${barChart(linhas, `Votos por candidato · ${e.titulo}`)}</div>
        ${listas.length > 1 && listas.length < linhas.length ? `<div><h3>Votos por lista</h3>${barChart(listas, `Votos por lista · ${e.titulo}`)}</div>` : ""}
      </div>
      ${roundSummary(r)}`;
  }

  // Cartão de uma eleição: cabeçalho com participação e botão de exportar, depois os gráficos de cada volta
  function electionCard({ e, stats, rondas, erro }, provisorio) {
    const acoes = `<div class="row-actions">${stats ? `<span class="model-tag">Participação ${percent(stats.participacao)} · ${number(stats.votantes)} / ${number(stats.habilitados)}</span>` : ""}<button type="button" data-integrity="${e.id}">Verificar integridade</button>${rondas.length ? `<button type="button" data-export="${e.id}">Exportar CSV</button>` : ""}</div>`;
    return `
      <article class="dash-card">
        ${cardHead("", escapeHtml(e.titulo), acoes)}
        <p class="muted">${provisorio ? "Resultados provisórios" : "Resultados finais"} · ${e.ano} · ${escapeHtml(e.periodo)}</p>
        <div data-integrity-result="${e.id}"></div>
        ${rondas.length
        ? rondas.map((r) => roundCharts(e, r, rondas.length > 1)).join("")
        : `<div class="empty-box">${escapeHtml(erro ? erro.message : "Ainda não existem votos.")}</div>`}
      </article>`;
  }

  // Resultado de "Verificar integridade": selos dos votos e urna contra participações
  const integrityResult = (r) => `
    <p class="notice"><b>${r.valida ? `${TV.icon("circle-check")} Urna íntegra` : `${TV.icon("circle-alert")} Foram encontrados problemas na urna`}</b>${r.rondas
      .map(
        (v) =>
          `${v.ronda}.ª volta: ${number(v.votos)} votos para ${number(v.participacoes)} participações${v.coincide ? "" : " (não coincide)"}${v.selos_invalidos ? ` · ${number(v.selos_invalidos)} com selo inválido` : ""}`
      )
      .join("<br>") || "Ainda não há voltas."}</p>`;

  const participationCard = (historico) => `
    <article class="dash-card">
      ${cardHead("COMPARAÇÃO", "Participação por eleição")}
      ${columnChart(
    historico.map(({ e, stats }) => ({
      nome: e.titulo,
      valor: stats ? stats.participacao : 0,
      detalhe: stats ? `${number(stats.votantes)} de ${number(stats.habilitados)} votaram` : "sem dados",
    })),
    "Participação em cada eleição encerrada"
  )}
    </article>`;

  const emptyCard = (titulo, texto) => `<article class="dash-card">${ui.empty(titulo, texto)}</article>`;

  const predictionCard = (previsao) => {
    if (!previsao) return "";
    if (!previsao.disponivel) {
      return `
        <article class="dash-card">
          ${cardHead("PREVISÃO IA", "Estimativa para a próxima eleição")}
          <div class="empty-box">${escapeHtml(previsao.aviso || "Previsão indisponível de momento.")}</div>
        </article>`;
    }
    const max = Math.max(1, ...previsao.previsoes.map((p) => p.percentagem_prevista));
    const meta = `<div class="row-actions">${previsao.erro_medio_abs != null ? `<span class="model-tag">Erro médio (MAE): ${number(previsao.erro_medio_abs)} p.p.</span>` : ""}<span class="model-tag">${number(previsao.eleicoes_analisadas)} eleições analisadas</span></div>`;
    return `
      <article class="dash-card">
        ${cardHead("PREVISÃO IA", "Estimativa para a próxima eleição", meta)}
        ${previsao.eleicao_base_titulo ? `<p class="muted">Projeção baseada nas listas de "${escapeHtml(previsao.eleicao_base_titulo)}" (apenas uso interno da equipa).</p>` : ""}
        ${previsao.aviso ? `<p class="notice">${TV.icon("circle-alert")} ${escapeHtml(previsao.aviso)}</p>` : ""}
        <div class="bar-chart" role="img" aria-label="Previsão de percentagem de votos por lista">
          ${previsao.previsoes
            .map(
              (p) => `
              <div class="bar-chart-row" title="${escapeHtml(`${p.lista}: ${percent(p.percentagem_prevista)}`)}">
                <span class="bar-chart-label"><b>${escapeHtml(p.lista)}</b></span>
                <span class="bar-chart-track"><i style="width:${(p.percentagem_prevista / max) * 100}%"></i></span>
                <span class="bar-chart-value"><b>${percent(p.percentagem_prevista)}</b>${p.percentagem_anterior != null ? `<small>anterior: ${percent(p.percentagem_anterior)}</small>` : ""}</span>
              </div>`
            )
            .join("")}
        </div>
      </article>`;
  };

  const resultsPage = (atuais, historico, previsao) => `
    ${head("APURAMENTO", "Resultados", "Votos por candidato e por lista, na eleição a decorrer e nas eleições anteriores.")}
    <h2 class="results-section-title">A decorrer</h2>
    ${atuais.length
      ? atuais.map((d) => electionCard(d, true)).join("")
      : emptyCard("Nenhuma eleição a decorrer", "Os resultados provisórios aparecem quando uma votação abre.")}
    <h2 class="results-section-title">Histórico</h2>
    ${historico.length
      ? `${participationCard(historico)}${historico.slice().reverse().map((d) => electionCard(d, false)).join("")}`
      : emptyCard("Ainda não há eleições encerradas")}
    ${previsao ? `<h2 class="results-section-title">Análise preditiva</h2>${predictionCard(previsao)}` : ""}`;

  Object.assign((TV.teamView = TV.teamView || {}), { resultsPage, integrityResult });
})();
