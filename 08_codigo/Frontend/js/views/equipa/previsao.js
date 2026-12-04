/* View · área da equipa, separador "Previsão": cartão da previsão de votos por IA.
   Os números vêm de GET /ia/previsao-proxima e são apenas para uso interno da equipa. */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { escapeHtml, number, percent } = TV.format;
  const { head, cardHead } = TV.blocks;

  // previsao segue o formato de app/schemas/previsao.py
  function previsaoCard(previsao, incluirValidacao = true) {
    if (!previsao) return "";

    const origem = previsao.origem_dados === "sinteticos"
      ? '<span class="model-tag">DADOS SINTÉTICOS · DEMONSTRAÇÃO</span>'
      : "";

    if (!previsao.disponivel) {
      return `
        <article class="dash-card">
          ${cardHead("PREVISÃO IA", "Estimativa para a próxima eleição", origem)}
          <div class="empty-box">${escapeHtml(previsao.aviso || "Previsão indisponível de momento.")}</div>
        </article>`;
    }

    const max = Math.max(1, ...previsao.previsoes.map((p) => p.percentagem_prevista));
    const meta = incluirValidacao
      ? `<div class="row-actions">
          ${previsao.erro_medio_abs != null ? `<span class="model-tag">Erro médio (MAE): ${number(previsao.erro_medio_abs)} p.p.</span>` : ""}
          ${previsao.rmse != null ? `<span class="model-tag">RMSE: ${number(previsao.rmse)} p.p.</span>` : ""}
          ${previsao.validacao ? `<span class="model-tag">${number(previsao.validacao.folds_cronologicos)} testes cronológicos</span>` : ""}
          <span class="model-tag">${number(previsao.eleicoes_analisadas)} eleições analisadas</span>
        </div>`
      : "";

    return `
      <article class="dash-card">
        ${cardHead("PREVISÃO IA", "Estimativa para a próxima eleição", `${origem}${meta}`)}
        ${previsao.eleicao_base_titulo ? `<p class="muted">Estimativa baseada no histórico sintético até ${escapeHtml(previsao.periodo_sintetico?.split("-").pop() || "ao último ano disponível")}. Esse é o fim dos dados fictícios, não o ano da previsão.</p>` : ""}
        ${previsao.aviso ? `<p class="notice">${TV.icon("circle-alert")} ${escapeHtml(previsao.aviso)}</p>` : ""}
        ${previsao.periodo_sintetico ? `<p class="muted">Período dos dados fictícios: ${escapeHtml(previsao.periodo_sintetico)}</p>` : ""}
        ${previsao.participacao_prevista_pct != null ? `<p class="muted">Participação prevista: <b>${percent(previsao.participacao_prevista_pct)}</b>${previsao.votos_validos_previstos != null ? ` · votos válidos previstos: <b>${number(previsao.votos_validos_previstos)}</b>` : ""}</p>` : ""}
        ${previsao.intervalo_95_pp != null ? `<p class="muted">Margem aproximada a 95%: ±${number(previsao.intervalo_95_pp)} pontos percentuais.</p>` : ""}
        <div class="bar-chart" role="img" aria-label="Previsão de percentagem de votos por lista">
          ${previsao.previsoes
            .map(
              (p) => `
              <div class="bar-chart-row" title="${escapeHtml(`${p.lista}: ${percent(p.percentagem_prevista)}`)}">
                <span class="bar-chart-label"><b>${escapeHtml(p.lista)}</b></span>
                <span class="bar-chart-track"><i style="width:${(p.percentagem_prevista / max) * 100}%"></i></span>
                <span class="bar-chart-value"><b>${percent(p.percentagem_prevista)}</b>${p.percentagem_anterior != null ? `<small>anterior: ${percent(p.percentagem_anterior)}</small>` : ""}${p.intervalo_95_min != null && p.intervalo_95_max != null ? `<small>95%: ${percent(p.intervalo_95_min)}–${percent(p.intervalo_95_max)}</small>` : ""}</span>
              </div>`
            )
            .join("")}
        </div>
      </article>`;
  }

  function previsaoValidacao(previsao) {
    if (!previsao) return "";
    if (!previsao.disponivel) {
      return `<p class="empty-box">${escapeHtml(previsao.aviso || "Validação indisponível de momento.")}</p>`;
    }

    return `
      <div class="row-actions" aria-label="Métricas de validação do modelo">
        ${previsao.erro_medio_abs != null ? `<span class="model-tag">Erro médio (MAE): ${number(previsao.erro_medio_abs)} p.p.</span>` : ""}
        ${previsao.rmse != null ? `<span class="model-tag">RMSE: ${number(previsao.rmse)} p.p.</span>` : ""}
        ${previsao.validacao ? `<span class="model-tag">${number(previsao.validacao.folds_cronologicos)} testes cronológicos</span>` : ""}
        <span class="model-tag">${number(previsao.eleicoes_analisadas)} eleições analisadas</span>
      </div>
      <p class="muted">Validação retrospetiva com dados fictícios; as métricas não medem resultados de eleições reais.</p>`;
  }

  // Página do separador: título + cartão (o aviso de "indisponível" vem já dentro do cartão)
  const previsaoPage = (previsao) => `
    ${head("ANÁLISE", "Previsão IA")}
    ${previsaoCard(previsao, false)}
    <article class="dash-card">
      ${cardHead("AVALIAÇÃO", "Validação do modelo")}
      <p class="muted">Consulta as métricas de testes cronológicos feitos exclusivamente com dados fictícios, isolados da urna eleitoral.</p>
      <button class="button button-outline" type="button" data-previsao-demonstracao>Ver validação</button>
      <div data-previsao-demonstracao-resultado aria-live="polite"></div>
    </article>`;

  Object.assign((TV.teamView = TV.teamView || {}), { previsaoPage, previsaoCard, previsaoValidacao });
})();
