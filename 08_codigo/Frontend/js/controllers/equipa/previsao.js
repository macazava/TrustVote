/* Controller · área da equipa, separador "Previsão": previsão de votos por IA (só administradores) */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { api, ui, panels } = TV;
  const { panel } = panels;

  // O ui.mount já trata do "a carregar" e do erro/retry; aqui só buscamos e desenhamos
  async function renderForecast() {
    const el = panel("forecast");
    const previsao = await api.ia.previsaoProxima();
    el.innerHTML = TV.teamView.previsaoPage(previsao);
    TV.forecastController.ligarLinhaTemporal(el, previsao);
    el.querySelector("[data-previsao-demonstracao]").addEventListener("click", async (event) => {
      const botao = event.currentTarget;
      try {
        const resultado = await ui.busy(
          botao,
          "A validar…",
          () => api.ia.previsaoDemonstracao()
        );
        el.querySelector("[data-previsao-demonstracao-resultado]").innerHTML =
          TV.teamView.previsaoValidacao(resultado);
      } catch (erro) {
        ui.toast(erro.message, true);
      }
    });
  }

  (TV.team = TV.team || {}).renderForecast = renderForecast;
})();
