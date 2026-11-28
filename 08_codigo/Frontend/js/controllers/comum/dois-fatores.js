/* Controller · autenticação de dois fatores no Perfil (eleitor e equipa):
   ativar (QR + código) ou desativar (código), com o formulário aberto na própria linha */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { api, ui, session } = TV;

  // root = separador do Perfil; redesenhar() volta a desenhá-lo com o estado novo e devolve-o
  function wire(root, redesenhar) {
    const botao = root.querySelector("[data-2fa-toggle]");
    const caixa = root.querySelector("#perfil-2fa");
    if (!botao || !caixa) return;

    const fechar = () => {
      caixa.hidden = true;
      caixa.innerHTML = "";
      botao.hidden = false;
      botao.setAttribute("aria-expanded", "false");
      botao.focus();
    };

    // Copiar a chave (a área da equipa não tem um "copiar" geral)
    caixa.addEventListener("click", (event) => {
      const copiar = event.target.closest("[data-copy]");
      if (!copiar) return;
      event.stopPropagation();
      ui.copy(copiar.dataset.copy);
    });

    // html = formulário a mostrar; confirmar(codigo) = pedido ao servidor; feito = aviso no fim
    const abrir = (html, confirmar, feito) => {
      caixa.innerHTML = html;
      caixa.hidden = false;
      botao.hidden = true;
      botao.setAttribute("aria-expanded", "true");
      const form = caixa.querySelector("[data-2fa-form]");
      const msg = form.querySelector(".form-message");
      form.querySelector("[data-2fa-cancel]").addEventListener("click", fechar);
      form.codigo.focus();
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        ui.message(msg, "");
        try {
          await ui.busy(form.querySelector('[type="submit"]'), "A confirmar…", () => confirmar(form.codigo.value.trim()));
        } catch (error) {
          form.codigo.select();
          return ui.message(msg, error.message);
        }
        await session.refresh();
        const novo = redesenhar();
        ui.toast(feito);
        novo?.querySelector("[data-2fa-toggle]")?.focus();
      });
    };

    botao.addEventListener("click", async () => {
      if (session.user.totp_ativo) {
        return abrir(TV.twoFactorView.disable(), (c) => api.auth.totpDesativar(c), "Autenticação de dois fatores desativada.");
      }
      try {
        // Cada "Ativar" gera uma chave nova; só passa a contar depois de confirmada com um código
        const config = await ui.busy(botao, "…", () => api.auth.totpConfigurar());
        abrir(TV.twoFactorView.setup(config), (c) => api.auth.totpAtivar(c), "Autenticação de dois fatores ativada.");
      } catch (error) {
        ui.toast(error.message, true);
      }
    });
  }

  TV.twoFactor = { wire };
})();
