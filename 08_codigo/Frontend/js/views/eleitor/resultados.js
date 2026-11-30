/* View · área do eleitor: "Resultados" (o quadro de cada eleição vem de views/resultados.js) */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { head } = TV.blocks;

  const resultsHead = () => head("INFORMAÇÃO ELEITORAL", "Resultados", "Participação e apuramento das eleições em curso e concluídas.");

  Object.assign((TV.voterView = TV.voterView || {}), { resultsHead });
})();
