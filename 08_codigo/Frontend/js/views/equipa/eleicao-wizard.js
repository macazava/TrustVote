/* View · área da equipa, formulário "Criar/Editar eleição" em passos (wizard).
   Substitui o formulário de página única por um stepper moderno:
   1 Identificação · 2 Candidatos · 3 Calendário · 4 Regras · 5 Revisão.
   Os dados vivem no controller (state.dados); a view só pinta. */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { escapeHtml, dateTime } = TV.format;
  const { head, stateBadge } = TV.blocks;
  const elections = TV.elections;

  const durations = [
    [60, "1 hora"],
    [240, "4 horas"],
    [1440, "1 dia"],
    [4320, "3 dias"],
    [10080, "1 semana"],
  ];

  const STEPS = [
    { id: 1, titulo: "Identificação", texto: "Nome e descrição" },
    { id: 2, titulo: "Candidatos", texto: "Quem se candidata" },
    { id: 3, titulo: "Calendário", texto: "Abertura e fecho" },
    { id: 4, titulo: "Regras", texto: "Quórum e fecho" },
    { id: 5, titulo: "Revisão", texto: "Confirmar dados" },
  ];

  // ===== Stepper: círculos ligados por uma linha, com visto nos concluídos =====
  function stepper(atual) {
    return `
      <ol class="wizard-stepper" role="list" aria-label="Passos do formulário">
        ${STEPS.map((s, i) => {
          const concluido = s.id < atual;
          const ativo = s.id === atual;
          return `<li class="wizard-step${ativo ? " is-active" : ""}${concluido ? " is-done" : ""}">
            <span class="wizard-step-circle" aria-current="${ativo ? "step" : "false"}">
              ${concluido ? TV.icon("check") : s.id}
            </span>
            <span class="wizard-step-label"><b>${escapeHtml(s.titulo)}</b><small>${escapeHtml(s.texto)}</small></span>
            ${i < STEPS.length - 1 ? `<span class="wizard-step-line" aria-hidden="true"></span>` : ""}
          </li>`;
        }).join("")}
      </ol>`;
  }

  // Mensagem de erro de um campo (se houver)
  const erro = (erros, campo) =>
    erros[campo] ? `<p class="field-error">${TV.icon("circle-alert")} ${escapeHtml(erros[campo])}</p>` : "";

  // ===== Passo 1: Identificação =====
  function stepIdentificacao(dados, erros) {
    return `
      <section class="wizard-step-content" data-step="1">
        <header class="wizard-step-head"><h2>Identificação</h2><p class="muted">O nome e a descrição que os eleitores vão ver.</p></header>
        <label class="field-label">Título
          <input name="titulo" required minlength="3" maxlength="150" placeholder="Ex.: Eleições para a Associação de Estudantes 2027" value="${escapeHtml(dados.titulo)}" aria-invalid="${erros.titulo ? "true" : "false"}">
          ${erro(erros, "titulo")}
        </label>
        <label class="field-label"><span>Descrição <span class="field-optional">opcional</span></span>
          <textarea name="descricao" rows="3" maxlength="5000" placeholder="O que se elege, para que mandato e quem pode votar.">${escapeHtml(dados.descricao)}</textarea>
        </label>
      </section>`;
  }

  // ===== Passo 2: Candidatos (lista em memória; gravada ao guardar) =====
  function stepCandidatos(dados, editavel) {
    return TV.teamView.candidatesStep(dados.candidatos || [], editavel);
  }

  // ===== Passo 3: Calendário =====
  function stepCalendario(dados, erros, editavel) {
    return `
      <section class="wizard-step-content" data-step="3">
        <header class="wizard-step-head"><h2>Calendário</h2><p class="muted">Quando abre e quando fecha a votação da 1.ª volta.</p></header>
        <div class="builder-dates">
          <label class="field-label">Abre
            <input type="datetime-local" name="inicio" required value="${escapeHtml(dados.inicio)}" aria-invalid="${erros.inicio ? "true" : "false"}">
            ${erro(erros, "inicio")}
          </label>
          <span class="builder-dates-arrow" aria-hidden="true">${TV.icon("arrow-right")}</span>
          <label class="field-label">Fecha
            <input type="datetime-local" name="fim" required value="${escapeHtml(dados.fim)}" aria-invalid="${erros.fim ? "true" : "false"}">
            ${erro(erros, "fim")}
          </label>
        </div>
        ${editavel ? `<div class="chip-row" role="group" aria-label="Atalhos de calendário">
          <button class="chip" type="button" data-start-now>Abrir daqui a 5 min</button>
          ${durations.map(([min, txt]) => `<button class="chip" type="button" data-duration="${min}" aria-pressed="false">${txt}</button>`).join("")}
        </div>` : ""}
      </section>`;
  }

  // ===== Passo 4: Regras =====
  function stepRegras(dados, erros, e, editavel, next) {
    return `
      <section class="wizard-step-content" data-step="4">
        <header class="wizard-step-head"><h2>Regras</h2><p class="muted">Validade do resultado e o que acontece à hora de fecho.</p></header>
        <div class="field-label">
          <span id="quorum-label">Quórum mínimo <span class="field-optional">% dos eleitores registados que têm de votar · 0 = sem quórum</span></span>
          <div class="quorum-control">
            <input type="range" min="0" max="100" step="1" value="${dados.quorum}" data-quorum-range aria-labelledby="quorum-label">
            <input type="number" name="quorum" min="0" max="100" step="0.01" value="${dados.quorum}" aria-labelledby="quorum-label">
          </div>
        </div>
        <div class="toggle-row builder-toggle">
          <div>
            <b>Encerrar automaticamente à hora de fecho</b>
            <small>A votação fecha, os votos são apurados e a eleição fica encerrada sem ninguém ter de carregar num botão.</small>
          </div>
          <button class="switch" type="button" role="switch" aria-checked="${dados.auto}" data-auto-close aria-label="Encerrar automaticamente à hora de fecho"></button>
        </div>
        ${e ? `<label class="field-label">Estado
          <select name="estado">
            <option value="">${elections.statusLabels[e.estado]} (atual)</option>
            ${next ? `<option value="${next[0]}">Passar para: ${next[1]}</option>` : ""}
          </select>
        </label>` : ""}
      </section>`;
  }

  // ===== Passo 5: Revisão e confirmação (só de leitura) =====
  function blocoResumo(titulo, valor, editarStep) {
    return `
      <div class="review-block">
        <div class="review-block-head"><h3>${escapeHtml(titulo)}</h3><button class="link-button" type="button" data-goto="${editarStep}">${TV.icon("pencil")} Editar</button></div>
        <div class="review-block-value">${valor}</div>
      </div>`;
  }

  function stepRevisao(dados, e) {
    const inicio = dados.inicio ? dateTime(dados.inicio) : "—";
    const fim = dados.fim ? dateTime(dados.fim) : "—";
    const duracao = (dados.inicio && dados.fim) ? TV.format.duration?.(Date.parse(dados.fim) - Date.parse(dados.inicio)) || "" : "";
    const candidatos = dados.candidatos || [];
    return `
      <section class="wizard-step-content" data-step="5">
        <header class="wizard-step-head"><h2>Revisão e confirmação</h2><p class="muted">Confira os dados antes de criar a eleição. Pode editar qualquer bloco.</p></header>
        <div class="review-grid">
          ${blocoResumo("Título", `<b>${escapeHtml(dados.titulo || "(sem título)")}</b>`, 1)}
          ${blocoResumo("Descrição", `<p>${escapeHtml(dados.descricao || "(sem descrição)")}</p>`, 1)}
          ${blocoResumo("Candidatos", candidatos.length
            ? `<p><b>${candidatos.length}</b> ${candidatos.length === 1 ? "candidato" : "candidatos"}<br><small class="muted">${candidatos.map((c) => escapeHtml(c.nome)).join(", ")}</small></p>`
            : "<p>Sem candidatos</p>", 2)}
          ${blocoResumo("Período de votação", `<p><b>${inicio}</b> → <b>${fim}</b>${duracao ? `<br><small class="muted">${escapeHtml(duracao)}</small>` : ""}</p>`, 3)}
          ${blocoResumo("Quórum", `<p>${Number(dados.quorum) > 0 ? `<b>${Number(dados.quorum)}%</b> dos eleitores` : "Sem quórum mínimo"}</p>`, 4)}
          ${blocoResumo("Fecho", `<p>${dados.auto ? "Automático à hora de fecho" : "Manual pela equipa"}</p>`, 4)}
        </div>
        <p class="form-message" role="status"></p>
      </section>`;
  }

  // ===== Botões de navegação (fixos no fundo no telemóvel) =====
  function navButtons(atual, e) {
    const ultimo = atual === STEPS.length;
    return `
      <div class="wizard-nav${ultimo ? " is-last" : ""}">
        <button class="button button-light" type="button" data-nav="back"${atual === 1 ? " disabled" : ""}>${TV.icon("chevron-left")} Voltar</button>
        ${ultimo
          ? `<button class="button button-primary" type="button" data-nav="submit">${e ? "Guardar alterações" : "Criar eleição"} ${TV.icon("arrow-right")}</button>`
          : `<button class="button button-primary" type="button" data-nav="next">Seguinte ${TV.icon("arrow-right")}</button>`}
      </div>`;
  }

  // Formulário completo: stepper + passo atual + navegação
  function electionWizard(e, { editavel, next, state }) {
    const { atual, dados, erros } = state;
    const conteudo =
      atual === 1 ? stepIdentificacao(dados, erros)
        : atual === 2 ? stepCandidatos(dados, editavel)
        : atual === 3 ? stepCalendario(dados, erros, editavel)
        : atual === 4 ? stepRegras(dados, erros, e, editavel, next)
        : stepRevisao(dados, e);
    return `
      ${head("GESTÃO ELEITORAL", e ? "Editar eleição" : "Criar eleição", "")}
      <form class="wizard" data-election-form novalidate>
        <div class="wizard-card dash-card">
          ${stepper(atual)}
          ${conteudo}
        </div>
        ${navButtons(atual, e)}
      </form>`;
  }

  Object.assign((TV.teamView = TV.teamView || {}), { electionWizard });
})();
