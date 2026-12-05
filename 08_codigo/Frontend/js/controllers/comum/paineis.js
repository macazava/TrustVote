/* Controller · troca de separador nas áreas do eleitor e da equipa (botões data-view) */
(function () {
  "use strict";

  const TV = window.TrustVote;

  // Botões que abrem separadores: o menu e, na área do eleitor, o avatar do topo (abre o Perfil)
  const BOTOES = ".panel-nav [data-view], .panel-user [data-view]";

  // Atalhos usados pelos controllers das duas áreas
  TV.panels = {
    // O separador <section data-panel="nome">
    panel: (name) => document.querySelector(`[data-panel="${name}"]`),
    // Abre um separador como se o utilizador tivesse clicado no menu
    go: (view) => [...document.querySelectorAll(BOTOES)].find((b) => b.dataset.view === view)?.click(),
    // Guarda o resultado ou o erro de um pedido, sem parar os outros
    attempt: (promise) => promise.then((data) => ({ data }), (error) => ({ error })),
  };

  document.addEventListener("DOMContentLoaded", () => {
    // O separador aberto fica no endereço (ex.: eleitor.html#results): atualizar a página,
    // o botão "voltar" do browser e os links partilhados abrem o separador certo.
    const views = [...document.querySelectorAll(BOTOES)].map((b) => b.dataset.view);
    const viewFromHash = () => {
      const view = decodeURIComponent(window.location.hash.slice(1));
      return views.includes(view) ? view : null;
    };

    // Troca de separador com transição suave (View Transitions), se o browser a suportar.
    // Só nos cliques do utilizador: quando o código muda de separador (go()) o separador tem de abrir já,
    // porque a seguir desenha e foca conteúdo dentro dele.
    const smooth = document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    function activateView(view, scroll = true, animate = false) {
      if (!document.querySelector(`[data-panel="${view}"]`)) return;
      // (se o browser não puder animar, a troca acontece na mesma; o aviso de "transição cancelada" é ignorado)
      if (smooth && animate) document.startViewTransition(() => showView(view, "instant")).ready.catch(() => {});
      else showView(view, scroll);
    }

    function showView(view, scroll) {
      const panel = document.querySelector(`[data-panel="${view}"]`);

      if (!panel) return;

      document.querySelectorAll("[data-panel]").forEach((item) => {
        item.classList.toggle("active", item.dataset.panel === view);
      });

      document.querySelectorAll("[data-view]").forEach((button) => {
        const active = button.dataset.view === view;
        button.classList.toggle("active", active);
        if (active) button.setAttribute("aria-current", "page");
        else button.removeAttribute("aria-current");
      });

      mostrarSeparadorAtivo();
      if (scroll) window.scrollTo({ top: 0, behavior: scroll === "instant" ? "instant" : "smooth" });
    }

    // Menu de separadores mais largo do que o ecrã: desliza até ao ativo e esbate as pontas
    // onde há mais separadores escondidos (classes tem-antes / tem-depois)
    const nav = document.querySelector(".panel-nav");
    function marcarPontas() {
      if (!nav) return;
      nav.classList.toggle("tem-antes", nav.scrollLeft > 2);
      nav.classList.toggle("tem-depois", nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2);
    }
    function mostrarSeparadorAtivo() {
      const ativo = nav && nav.querySelector(".active");
      if (!ativo || nav.scrollWidth <= nav.clientWidth) return marcarPontas();
      nav.scrollTo({ left: ativo.offsetLeft - nav.offsetLeft - (nav.clientWidth - ativo.offsetWidth) / 2, behavior: "smooth" });
      marcarPontas();
    }
    nav?.addEventListener("scroll", marcarPontas, { passive: true });
    window.addEventListener("resize", mostrarSeparadorAtivo);
    requestAnimationFrame(mostrarSeparadorAtivo);

    // ===== Sidebar da Área da Equipa: recolher / expandir (só existe no equipa.html) =====
    // A preferência fica em localStorage (trustvote:sidebar) e é aplicada antes de pintar pelo script no <head>.
    const alternarSidebar = document.querySelector("[data-sidebar-toggle]");
    if (alternarSidebar) {
      const aplicarSidebar = (recolhida) => {
        document.documentElement.dataset.sidebar = recolhida ? "collapsed" : "expanded";
        alternarSidebar.setAttribute("aria-expanded", String(!recolhida));
        const acao = recolhida ? "Expandir menu" : "Recolher menu";
        alternarSidebar.setAttribute("aria-label", acao);
        alternarSidebar.title = acao;
      };
      aplicarSidebar(document.documentElement.dataset.sidebar === "collapsed");
      alternarSidebar.addEventListener("click", () => {
        const recolhida = document.documentElement.dataset.sidebar !== "collapsed";
        aplicarSidebar(recolhida);
        try {
          localStorage.setItem("trustvote:sidebar", recolhida ? "collapsed" : "expanded");
        } catch (e) { }
      });
    }

    document.querySelectorAll("[data-view]").forEach((button) => {
      button.addEventListener("click", (event) => {
        const view = button.dataset.view;
        activateView(view, true, event.isTrusted);
        if (viewFromHash() !== view) history.pushState(null, "", `#${view}`);
      });
    });

    // Botões "voltar" / "avançar" do browser
    window.addEventListener("popstate", () => activateView(viewFromHash() || views[0]));

    // Separador pedido no endereço ao abrir a página
    const inicial = viewFromHash();
    if (inicial) activateView(inicial, false);
  });
})();
