/* View · área da equipa, passo "Candidatos" do wizard (lista mantida em memória).
   A grelha reutiliza os mesmos estilos dos cartões de candidatos finais. */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { escapeHtml, initials } = TV.format;
  const orgaoLabels = TV.elections.orgaoLabels;

  const anos = [1, 2, 3, 4, 5, 6];

  // Um candidato na lista (mesmo aspeto dos cartões finais, mas sem órgão/ações quando bloqueado)
  const row = (c, i, editavel) => `
    <article class="cand-tile" data-cand-row>
      <header class="cand-tile-head">
        <span class="cand-avatar" aria-hidden="true">${escapeHtml(initials(c.nome || "?"))}</span>
        <div class="cand-tile-id">
          <small class="mono">Opção ${String(i + 1).padStart(2, "0")}</small>
          <h3>${escapeHtml(c.nome)}</h3>
        </div>
      </header>
      <div class="cand-tags">
        <span class="cand-tag is-orgao">${escapeHtml(orgaoLabels[c.orgao] || c.orgao || "")}</span>
        ${c.partido ? `<span class="cand-tag">${escapeHtml(c.partido)}</span>` : ""}
        ${c.curso || c.ano ? `<span class="cand-tag is-plain">${escapeHtml([c.curso, c.ano ? `${c.ano}.º ano` : ""].filter(Boolean).join(", "))}</span>` : ""}
      </div>
      <p class="cand-desc${c.descricao ? "" : " is-empty"}">${escapeHtml(c.descricao || "Sem descrição.")}</p>
      ${editavel
        ? `<footer class="cand-tile-actions">
            <button class="link-button" type="button" data-cand-edit="${i}">Editar</button>
            <button class="link-button is-danger" type="button" data-cand-remove="${i}">Remover</button>
          </footer>`
        : ""}
    </article>`;

  function candidatesStep(candidatos, editavel) {
    return `
      <section class="wizard-step-content" data-step="2">
        <header class="wizard-step-head"><h2>Candidatos</h2><p class="muted">Quem aparece no boletim de voto. Pode adicionar vários.</p></header>
        ${candidatos.length
          ? `<div class="cand-grid" data-cand-grid>${candidatos.map((c, i) => row(c, i, editavel)).join("")}</div>`
          : '<p class="muted">Ainda sem candidatos. Adicione o primeiro para aparecer no boletim.</p>'}
        ${editavel
          ? `<div class="cand-editor" data-cand-editor hidden>
              <div class="cand-form" data-cand-form>
                <input type="hidden" name="cand-indice">
                <h3 data-cand-form-title>Novo candidato</h3>
                <label class="field-label">Nome completo<input name="cand-nome" required maxlength="255" placeholder="Ex.: Ana Martins" autocomplete="off"></label>
                <fieldset class="segmented">
                  <legend>Órgão</legend>
                  ${Object.entries(orgaoLabels).map(([valor, nome], i) => `<label><input type="radio" name="cand-orgao" value="${valor}"${i === 0 ? " checked" : ""}><span>${nome}</span></label>`).join("")}
                </fieldset>
                <div class="cand-form-grid">
                  <label class="field-label">Lista <span class="field-optional">opcional</span><input name="cand-partido" maxlength="200" placeholder="Ex.: Lista A"></label>
                  <label class="field-label">Curso <span class="field-optional">opcional</span><input name="cand-curso" maxlength="150" placeholder="Ex.: Design de Jogos"></label>
                  <label class="field-label">Ano <select name="cand-ano"><option value="">—</option>${anos.map((a) => `<option value="${a}">${a}.º ano</option>`).join("")}</select></label>
                </div>
                <label class="field-label"><span>Descrição <span class="field-optional">opcional</span></span><textarea name="cand-descricao" rows="3" maxlength="5000" placeholder="Propostas principais, numa ou duas frases."></textarea></label>
                <div class="form-actions">
                  <button class="button button-light" type="button" data-cand-cancel>Cancelar</button>
                  <button class="button button-primary" type="button" data-cand-save>Guardar candidato</button>
                </div>
              </div>
              <aside class="cand-preview" data-cand-preview aria-hidden="true"></aside>
            </div>
            <div class="row-actions"><button class="button button-outline" type="button" data-cand-add>Adicionar candidato</button></div>`
          : ""}
      </section>`;
  }

  Object.assign((TV.teamView = TV.teamView || {}), { candidatesStep });
})();
