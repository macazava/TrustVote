/* Controller · área do eleitor: separador "Resultados" */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { api, ui } = TV;
  const { panel } = TV.panels;
  const voter = TV.voter;

  // ===== Resultados: um quadro por eleição em curso ou encerrada (views/resultados.js) =====
  voter.renderResults = function renderResults() {
    const el = panel("results");
    const view = TV.voterView;
    const quadro = TV.resultsView;
    const comResultados = voter.state.lista.filter((e) => ["em_curso", "encerrada"].includes(e.estado));
    if (!comResultados.length) {
      el.innerHTML = view.resultsHead() + view.emptyCard("Resultados ainda não disponíveis", "Os resultados aparecem quando uma eleição começa.");
      return;
    }
    // Primeiro as que já têm resultados (encerradas), depois as que estão a decorrer
    comResultados.sort((a, b) => (a.estado === "encerrada" ? 0 : 1) - (b.estado === "encerrada" ? 0 : 1));
    el.innerHTML = view.resultsHead() + comResultados.map((e) => `<div data-result="${e.id}"></div>`).join("");
    // Participação ao vivo da eleição em destaque (pública), mostrada enquanto os resultados não saem
    const aoVivo = api.publico.resumo().catch(() => null);
    comResultados.forEach((e) => {
      const slot = el.querySelector(`[data-result="${e.id}"]`);
      ui.mount(slot, async () => {
        try {
          slot.innerHTML = quadro.board(e, await api.votacao.resultados(e.id));
        } catch (error) {
          // 409: a votação ainda está aberta (aviso normal); outros erros mostram "Tentar novamente"
          if (error.status !== 409) throw error;
          const dados = await aoVivo;
          slot.innerHTML = quadro.pending(e, { aoVivo: dados && dados.eleicao.id === e.id ? dados : null });
        }
      });
    });
  };
})();
