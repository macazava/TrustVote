/* View · estimativa de IA usada na área da equipa e na demonstração pública. */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { escapeHtml, number, percent } = TV.format;
  const { head, cardHead } = TV.blocks;
  const seriesClass = (indice) => `forecast-series-${indice % 3}`;

  function previsaoHistoricoDetalhe(eleicao) {
    if (!eleicao || !Array.isArray(eleicao.listas) || !eleicao.listas.length) return "";

    const maiorVotacao = Math.max(...eleicao.listas.map((lista) => lista.votos));
    const maisVotadas = eleicao.listas
      .filter((lista) => lista.votos === maiorVotacao)
      .map((lista) => lista.lista);
    const destaque = maisVotadas.length > 1
      ? `Empate entre ${maisVotadas.map(escapeHtml).join(", ")}`
      : `Lista mais votada na simulação: ${escapeHtml(maisVotadas[0])}`;

    return `
      <div class="forecast-history-detail">
        <div class="forecast-history-summary">
          <div><small>PARTICIPAÇÃO FICTÍCIA</small><b>${percent(eleicao.participacao_pct)}</b></div>
          <div><small>VOTOS VÁLIDOS</small><b>${number(eleicao.votos_validos)}</b></div>
          <p>${destaque}</p>
        </div>
        <div class="forecast-history-bars" role="group" aria-label="Votos fictícios por lista em ${number(eleicao.ano)}">
          ${eleicao.listas.map((lista) => {
            const percentagem = Math.max(0, Math.min(100, Number(lista.percentagem) || 0));
            return `
              <div class="forecast-history-row">
                <b>${escapeHtml(lista.lista)}</b>
                <span class="forecast-history-track" role="img" aria-label="${escapeHtml(`${number(lista.votos)} votos, ${percent(percentagem)}`)}"><i style="width:${percentagem}%"></i></span>
                <span>${number(lista.votos)} · ${percent(percentagem)}</span>
              </div>`;
          }).join("")}
        </div>
      </div>`;
  }

  function previsaoHistorico(previsao) {
    const historico = Array.isArray(previsao.historico_sintetico)
      ? previsao.historico_sintetico
      : [];
    if (!historico.length) return "";

    const listas = [...new Set(historico.flatMap((eleicao) => eleicao.listas.map((lista) => lista.lista)))].sort();
    const largura = 760;
    const altura = 300;
    const margem = { esquerda: 48, direita: 16, topo: 16, inferior: 34 };
    const larguraGrafico = largura - margem.esquerda - margem.direita;
    const alturaGrafico = altura - margem.topo - margem.inferior;
    const x = (indice) => historico.length === 1
      ? margem.esquerda + larguraGrafico / 2
      : margem.esquerda + (indice / (historico.length - 1)) * larguraGrafico;
    const y = (valor) => margem.topo + ((100 - Math.max(0, Math.min(100, Number(valor) || 0))) / 100) * alturaGrafico;
    const ticks = [0, 25, 50, 75, 100];
    const grelha = ticks.map((tick) => `
      <g aria-hidden="true">
        <line class="forecast-timeline-grid" x1="${margem.esquerda}" x2="${largura - margem.direita}" y1="${y(tick)}" y2="${y(tick)}"></line>
        <text class="forecast-timeline-axis" x="${margem.esquerda - 8}" y="${y(tick) + 4}" text-anchor="end">${tick}%</text>
      </g>`).join("");
    const anos = historico.map((eleicao, indice) => `
      <text class="forecast-timeline-axis" x="${x(indice)}" y="${altura - 8}" text-anchor="middle">${number(eleicao.ano)}</text>`).join("");
    const linhas = listas.map((lista, indiceLista) => {
      const pontos = historico.map((eleicao, indiceEleicao) => {
        const resultado = eleicao.listas.find((item) => item.lista === lista);
        return { ano: eleicao.ano, percentagem: resultado ? resultado.percentagem : 0, indice: indiceEleicao };
      });
      const classe = seriesClass(indiceLista);
      const coordenadas = pontos.map((ponto) => `${x(ponto.indice)},${y(ponto.percentagem)}`).join(" ");
      const marcadores = pontos.map((ponto) => `
        <circle class="forecast-timeline-point ${classe}${ponto.indice === historico.length - 1 ? " is-selected" : ""}"
          data-history-year-marker="${ponto.ano}" cx="${x(ponto.indice)}" cy="${y(ponto.percentagem)}" r="4">
          <title>${escapeHtml(lista)} · ${number(ponto.ano)}: ${percent(ponto.percentagem)}</title>
        </circle>`).join("");
      return `<polyline class="forecast-timeline-line ${classe}" points="${coordenadas}"></polyline>${marcadores}`;
    }).join("");
    const inicial = historico[historico.length - 1];

    return `
      <section class="forecast-timeline" data-forecast-timeline aria-labelledby="forecast-timeline-title">
        <h3 id="forecast-timeline-title">Evolução das listas nos dados fictícios</h3>
        <p class="muted">Percentagem de votos por ano. Selecione um ano para consultar votos e participação da simulação.</p>
        <div class="forecast-timeline-chart">
          <svg class="forecast-timeline-svg" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Evolução fictícia da percentagem de votos das listas entre ${number(historico[0].ano)} e ${number(inicial.ano)}">
            ${grelha}${anos}${linhas}
          </svg>
        </div>
        <ul class="forecast-timeline-legend" aria-label="Listas">
          ${listas.map((lista, indice) => `<li><span class="forecast-legend-mark ${seriesClass(indice)}" aria-hidden="true"></span>${escapeHtml(lista)}</li>`).join("")}
        </ul>
        <div class="forecast-timeline-years" role="group" aria-label="Selecionar ano da demonstração">
          ${historico.map((eleicao, indice) => `<button class="button button-outline button-small" type="button" data-forecast-year="${number(eleicao.ano)}" aria-pressed="${indice === historico.length - 1}">${number(eleicao.ano)}</button>`).join("")}
        </div>
        <div data-forecast-year-detail aria-live="polite">${previsaoHistoricoDetalhe(inicial)}</div>
      </section>`;
  }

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
          ${previsaoHistorico(previsao)}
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
        ${previsao.intervalo_95_pp != null ? `<details class="forecast-explainer">
          <summary>Como interpretar esta margem?</summary>
          <p>É uma margem exploratória calculada a partir dos erros dos testes cronológicos com dados fictícios. Não é uma garantia nem um intervalo calibrado para eleições reais.</p>
        </details>` : ""}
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
        ${previsaoHistorico(previsao)}
      </article>`;
  }

  function previsaoValidacao(previsao) {
    if (!previsao) return "";
    if (!previsao.disponivel) {
      return `<p class="empty-box">${escapeHtml(previsao.aviso || "Validação indisponível de momento.")}</p>`;
    }

    const detalhes = previsao.validacao && Array.isArray(previsao.validacao.detalhes_cronologicos)
      ? previsao.validacao.detalhes_cronologicos
      : [];
    const testesHtml = detalhes.length
      ? `<details class="forecast-validation-details">
          <summary>Consultar os ${number(detalhes.length)} testes cronológicos</summary>
          <p class="muted">Em cada teste, o modelo é treinado apenas com anos anteriores. A comparação usa exclusivamente resultados fictícios.</p>
          <div class="forecast-folds">
            ${detalhes.map((fold) => `
              <details class="forecast-fold">
                <summary>Treino até ${number(fold.ano_treino_ate)} · teste ${number(fold.ano_testado)} · MAE ${number(fold.erro_medio_abs)} p.p.</summary>
                <div class="forecast-fold-table-wrap">
                  <table class="forecast-fold-table">
                    <thead><tr><th>Lista</th><th>Estimativa</th><th>Referência fictícia</th><th>Erro</th></tr></thead>
                    <tbody>
                      ${fold.listas.map((lista) => `<tr>
                        <th scope="row">${escapeHtml(lista.lista)}</th>
                        <td>${percent(lista.percentagem_prevista)}</td>
                        <td>${percent(lista.percentagem_observada)}</td>
                        <td>${number(lista.erro_pp)} p.p.</td>
                      </tr>`).join("")}
                    </tbody>
                  </table>
                </div>
              </details>`).join("")}
          </div>
        </details>`
      : "";

    return `
      <div class="row-actions" aria-label="Métricas de validação do modelo">
        ${previsao.erro_medio_abs != null ? `<span class="model-tag">Erro médio (MAE): ${number(previsao.erro_medio_abs)} p.p.</span>` : ""}
        ${previsao.rmse != null ? `<span class="model-tag">RMSE: ${number(previsao.rmse)} p.p.</span>` : ""}
        ${previsao.validacao ? `<span class="model-tag">${number(previsao.validacao.folds_cronologicos)} testes cronológicos</span>` : ""}
        <span class="model-tag">${number(previsao.eleicoes_analisadas)} eleições analisadas</span>
      </div>
      <p class="muted">Validação retrospetiva com dados fictícios; as métricas não medem resultados de eleições reais.</p>
      ${testesHtml}`;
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

  Object.assign((TV.teamView = TV.teamView || {}), {
    previsaoPage,
    previsaoCard,
    previsaoValidacao,
    previsaoHistoricoDetalhe,
  });
})();
