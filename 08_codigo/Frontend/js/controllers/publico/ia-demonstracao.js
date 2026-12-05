/* Controller · demonstração pública e só de leitura da estimativa sintética. */
document.addEventListener("DOMContentLoaded", () => {
  const TV = window.TrustVote;
  const alvo = document.querySelector("[data-ia-demonstracao]");
  if (!alvo) return;

  TV.ui.mount(alvo, async () => {
    const previsao = await TV.api.publico.demonstracaoIA();
    alvo.innerHTML = `
      ${TV.teamView.previsaoCard(previsao, false)}
      <article class="dash-card">
        <h2>Validação do modelo</h2>
        <p class="muted">Testes cronológicos realizados exclusivamente com dados fictícios.</p>
        ${TV.teamView.previsaoValidacao(previsao)}
      </article>`;
    TV.forecastController.ligarLinhaTemporal(alvo, previsao);
  });
});
