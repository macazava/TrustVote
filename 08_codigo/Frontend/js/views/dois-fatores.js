/* View · autenticação de dois fatores (TOTP) no Perfil do eleitor e da equipa:
   a linha com o estado e o botão, e os formulários de ativar (QR + código) e desativar (código) */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { escapeHtml } = TV.format;

  // Linha de definições + caixa onde abre o formulário (controllers/comum/dois-fatores.js)
  const row = (user) => `
    <div class="settings-row">
      <div class="settings-label"><span>Autenticação de dois fatores</span><small>Além da palavra-passe, o login pede um código da aplicação autenticadora.</small></div>
      <div class="settings-value">${user.totp_ativo ? '<span class="settings-state">Ativa</span>' : '<span class="settings-state is-off">Desativada</span>'}</div>
      <div class="settings-action"><button class="button button-light button-small" type="button" data-2fa-toggle aria-expanded="false" aria-controls="perfil-2fa">${user.totp_ativo ? "Desativar" : "Ativar"}</button></div>
    </div>
    <div class="settings-expand" id="perfil-2fa" hidden></div>`;

  const campoCodigo = `
    <label class="field-label settings-2fa-code">Código de 6 dígitos
      <input name="codigo" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6"
        title="Os 6 dígitos da aplicação autenticadora" placeholder="123456" required>
    </label>`;

  const acoes = (confirmar) => `
    <p class="form-message" role="status"></p>
    <div class="settings-form-actions">
      <button class="button button-light" type="button" data-2fa-cancel>Cancelar</button>
      <button class="button button-primary" type="submit">${confirmar}</button>
    </div>`;

  // Ativar: QR (ou chave) para a aplicação autenticadora e um código para confirmar
  const setup = (config) => `
    <form data-2fa-form>
      <div class="settings-2fa">
        ${TV.qr.svg(config.uri, "Código QR para a aplicação autenticadora")}
        <ol class="settings-2fa-steps">
          <li>Instale uma aplicação autenticadora no telemóvel (Google Authenticator, Microsoft Authenticator ou outra).</li>
          <li>Leia este código QR com a aplicação. Se não conseguir, introduza a chave
            <span class="mono">${escapeHtml(config.segredo.match(/.{1,4}/g).join(" "))}</span>
            <button class="link-button" type="button" data-copy="${escapeHtml(config.segredo)}" aria-label="Copiar chave">Copiar</button></li>
          <li>Escreva o código de 6 dígitos que a aplicação mostra.</li>
        </ol>
        <!-- No telemóvel o QR está no mesmo ecrã: o link otpauth:// abre a aplicação já com a conta (só em ecrãs tácteis) -->
        <a class="button button-outline settings-2fa-app" href="${escapeHtml(config.uri)}">${TV.icon("shield-check")} Abrir na app autenticadora</a>
      </div>
      ${campoCodigo}
      ${acoes("Ativar")}
    </form>`;

  const disable = () => `
    <form data-2fa-form>
      <p class="settings-2fa-help">Para desativar, confirme com o código atual da aplicação autenticadora.</p>
      ${campoCodigo}
      ${acoes("Desativar")}
    </form>`;

  TV.twoFactorView = { row, setup, disable };
})();
