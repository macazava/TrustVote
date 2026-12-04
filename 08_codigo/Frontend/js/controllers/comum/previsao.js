/* Controller partilhado: seleção de anos na linha temporal da demonstração sintética. */
(function () {
  "use strict";

  const TV = window.TrustVote;

  function ligarLinhaTemporal(container, previsao) {
    const historico = Array.isArray(previsao.historico_sintetico)
      ? previsao.historico_sintetico
      : [];
    if (!historico.length) return;

    container.querySelectorAll("[data-forecast-year]").forEach((botao) => {
      botao.addEventListener("click", () => {
        const ano = Number(botao.dataset.forecastYear);
        const eleicao = historico.find((item) => item.ano === ano);
        if (!eleicao) return;

        container.querySelectorAll("[data-forecast-year]").forEach((outro) => {
          outro.setAttribute("aria-pressed", String(outro === botao));
        });
        container.querySelectorAll("[data-history-year-marker]").forEach((marcador) => {
          marcador.classList.toggle(
            "is-selected",
            Number(marcador.dataset.historyYearMarker) === ano,
          );
        });
        container.querySelector("[data-forecast-year-detail]").innerHTML =
          TV.teamView.previsaoHistoricoDetalhe(eleicao);
      });
    });
  }

  TV.forecastController = { ligarLinhaTemporal };
})();
