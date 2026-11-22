/* View · área da equipa, "Perfil" (abre ao clicar no avatar do topo): dados da conta de
   administrador e segurança do acesso (palavra-passe e autenticação de dois fatores) */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { escapeHtml, initials } = TV.format;
  const t = (TV.teamView = TV.teamView || {});

  const row = (rotulo, valor, acao = "", ajuda = "") => `
    <div class="settings-row">
      <div class="settings-label"><span>${rotulo}</span>${ajuda ? `<small>${ajuda}</small>` : ""}</div>
      <div class="settings-value">${valor}</div>
      ${acao ? `<div class="settings-action">${acao}</div>` : ""}
    </div>`;

  const profilePage = (user) => `
    <section class="profile-hero">
      <span class="profile-avatar" aria-hidden="true">${escapeHtml(initials(user.nome))}</span>
      <div class="profile-id">
        <small>CONTA DA EQUIPA</small>
        <h1 tabindex="-1">${escapeHtml(user.nome)}</h1>
        <p>${escapeHtml(user.email)}</p>
      </div>
      <div class="profile-tags">
        <span>${TV.icon("shield-check")} Administrador</span>
      </div>
    </section>
    <div class="settings-content team-profile">
      <section class="settings-section" id="perfil-seguranca" aria-labelledby="perfil-seguranca-titulo">
        <header>
          <h2 id="perfil-seguranca-titulo">Segurança</h2>
          <p>As contas da equipa gerem eleições e eleitores: recomendamos ativar a autenticação de dois fatores.</p>
        </header>
        <div class="settings-rows">
          ${row(
            "Palavra-passe",
            '<span class="settings-dots" aria-label="Definida">••••••••••</span>',
            '<button class="button button-light button-small" type="button" data-password-toggle aria-expanded="false" aria-controls="perfil-password">Alterar</button>',
            "Pelo menos 8 caracteres, com letras e números."
          )}
          <div class="settings-expand" id="perfil-password" hidden>
            <form data-password-form>
              <div class="settings-form-grid">
                <label class="field-label">Palavra-passe atual<input type="password" name="atual" autocomplete="current-password" minlength="8" required></label>
                <span></span>
                <label class="field-label">Nova palavra-passe<input type="password" name="nova" autocomplete="new-password" minlength="8" required></label>
                <label class="field-label">Repetir a nova<input type="password" name="repetir" autocomplete="new-password" minlength="8" required></label>
              </div>
              <p class="form-message" role="status"></p>
              <div class="settings-form-actions">
                <button class="button button-light" type="button" data-password-cancel>Cancelar</button>
                <button class="button button-primary" type="submit">Guardar palavra-passe</button>
              </div>
            </form>
          </div>
          ${TV.twoFactorView.row(user)}
        </div>
      </section>
    </div>`;

  Object.assign(t, { profilePage });
})();
