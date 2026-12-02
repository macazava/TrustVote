/* Controller · área da equipa, separador "Previsão": previsão de votos por IA (só administradores) */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { api, panels } = TV;
  const { panel } = panels;

  // O ui.mount já trata do "a carregar" e do erro/retry; aqui só buscamos e desenhamos
  async function renderForecast() {
    const el = panel("forecast");
    const previsao = await api.ia.previsaoProxima();
    el.innerHTML = TV.teamView.previsaoPage(previsao);
  }

  (TV.team = TV.team || {}).renderForecast = renderForecast;
})();
