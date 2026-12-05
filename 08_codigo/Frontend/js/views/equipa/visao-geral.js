/* View · área da equipa, separador "Visão geral": números da eleição, votos por hora e resultados provisórios */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { ui } = TV;
  const { escapeHtml, number, percent, dateTime } = TV.format;
  const { head, cardHead, stateBadge } = TV.blocks;
  const { lineChart, barChart } = TV.charts;
  const { resultRows } = TV.results;
  const { statusLabels } = TV.elections;

  const metricCard = (titulo, destaque, valor, extra) => `
    <article class="metric-card">
      <small>${titulo}</small><em>${destaque}</em>
      <b>${valor}</b>
      ${extra}
    </article>`;

  const overviewElection = (e) => {
    const candidatos = (e.candidatos || []).filter((c) => c.ativo).length;
    return `
      <div class="election-row${e.estado === "em_curso" ? "" : " is-muted"}">
        <span class="round-mark">${TV.icon("vote")}</span>
        <div>
          ${stateBadge(e.estado)}
          <h3>${escapeHtml(e.titulo)}</h3>
          <small>${escapeHtml(e.periodo)} · ${number(candidatos)} candidatos ativos</small>
        </div>
        <div class="turnout"><b>${number(candidatos)}</b><small>candidatos</small></div>
        <button class="button button-outline" type="button" data-overview-edit="${e.id}">${e.estado === "rascunho" ? "Configurar" : "Gerir"}</button>
      </div>`;
  };

  // d = { eleicao, lista, stats, resultados, serie, ultimaHora, emCurso, encerradas, rondaAtual, restante }
  function overview(d) {
    const { eleicao, lista, stats, resultados, serie, ultimaHora, emCurso, encerradas, rondaAtual, restante } = d;
    const s = stats.data;
    return `
      ${head("CENTRO DE OPERAÇÕES", "Visão geral", "", eleicao ? stateBadge(eleicao.aberta ? "em_curso" : eleicao.estado) : "")}
      <div class="admin-metrics grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4">
        ${metricCard(
      "PARTICIPAÇÃO",
      s ? percent(s.participacao) : "",
      s ? `${number(s.votantes)} <small style="font-size:12px">/ ${number(s.eleitores)}</small>` : "—",
      `<div class="bar"><i style="width:${s ? Math.min(100, s.participacao) : 0}%"></i></div>`
    )}
        ${metricCard(
      "VOTOS REGISTADOS",
      eleicao ? escapeHtml(statusLabels[eleicao.estado]) : "",
      s ? number(s.votantes) : "—",
      `<span>${ultimaHora !== null ? `${number(ultimaHora)} na última hora` : escapeHtml(stats.error ? stats.error.message : "Sem eleição ativa")}</span>`
    )}
        ${metricCard(
      "TEMPO RESTANTE",
      eleicao ? escapeHtml(eleicao.voltaLabel.split(" · ")[0].toUpperCase()) : "",
      restante || "—",
      `<span>${eleicao && eleicao.fim ? `Fecha a ${dateTime(eleicao.fim)}` : "Sem votação marcada"}</span>`
    )}
        ${metricCard(
      "ELEIÇÕES",
      `${number(lista.length)} NO TOTAL`,
      `${number(emCurso)} <small style="font-size:12px">em curso</small>`,
      `<span>${number(encerradas)} encerradas · ${number(lista.length - emCurso - encerradas)} em preparação</span>`
    )}
      </div>
      <article class="dash-card overview-elections">
        ${cardHead("GESTÃO ELEITORAL", `Eleições criadas · ${number(lista.length)}`)}
        ${lista.length
        ? `<div class="election-rows">${lista.map(overviewElection).join("")}</div>`
        : ui.empty("Ainda não existem eleições", "As eleições criadas vão aparecer aqui.")}
      </article>
      <div class="overview-grid grid-cols-1 xl:grid-cols-[1.6fr_1fr]">
        <article class="dash-card">
          ${cardHead("PARTICIPAÇÃO", "Votos ao longo do tempo", eleicao ? `<span class="model-tag">${escapeHtml(eleicao.titulo)}</span>` : "")}
          ${serie.length
        ? lineChart(serie)
        : ui.empty("Ainda sem votos", stats.error ? stats.error.message : "O gráfico aparece quando a primeira votação abrir.")}
        </article>
        <article class="dash-card">
          ${cardHead("RESULTADOS PROVISÓRIOS", "Votos por candidato")}
          ${rondaAtual && rondaAtual.candidatos.length
        ? barChart(resultRows(rondaAtual, eleicao.candidatos).slice(0, 5), "Votos por candidato na eleição em curso")
        : ui.empty("Sem resultados por enquanto", resultados.error ? resultados.error.message : "Os votos por candidato aparecem durante a votação.")
      }
          <button class="button button-outline" type="button" data-go="results">Ver todos os resultados ${TV.icon("arrow-right")}</button>
        </article>
      </div>`;
  }

  (TV.teamView = TV.teamView || {}).overview = overview;
})();
