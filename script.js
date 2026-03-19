import {
  buildDatalist,
  toggleSaidaFields,
  atualizaResumo,
  atualizaTabela,
  atualizaDashboardTable,
  atualizaMetrics,
  atualizaChequesDisponiveisSaida,
} from "./js/ui.js";
import { registrarCheque } from "./js/cheque.js";
import { initParticles } from "./js/particles.js";
import { bindExportButton } from "./js/export.js";
import { state, persistState } from "./js/state.js";
import { showConfirm, showToast } from "./js/helpers.js";

const sectionTitles = {
  dashboard: { title: "Dashboard", subtitle: "Visão geral do controle de cheques" },
  registrar: { title: "Registrar Cheque", subtitle: "Preencha os dados para registrar um novo cheque" },
  registros: { title: "Registros", subtitle: "Todos os cheques registrados no sistema" },
};

function shouldReduceMotion() {
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
}

function initTopbarClock() {
  const el = document.getElementById("topbar-clock");
  if (!el) return;

  const fmt = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const update = () => {
    el.textContent = fmt.format(new Date());
  };

  update();
  setInterval(update, 1000);
}

function initGsapScrollAnimations() {
  if (!window.gsap || !window.ScrollTrigger) return;
  if (shouldReduceMotion()) return;

  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ overwrite: "auto" });

  document.documentElement.classList.add("gsap-ready");

  // Reveal por scroll (entrada suave, blur e leve parallax)
  const revealEls = [...document.querySelectorAll(".gsap-fade, .gsap-card, .gsap-field")];
  if (revealEls.length) {
    gsap.set(revealEls, { opacity: 0, y: 18, filter: "blur(10px)", scale: 0.99 });

    revealEls.forEach((el, i) => {
      const isFirstFold = i < 6;
      gsap.to(el, {
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        scale: 1,
        duration: isFirstFold ? 0.85 : 0.75,
        ease: "power2.out",
        delay: isFirstFold ? i * 0.03 : 0,
        scrollTrigger: {
          trigger: el,
          start: "top 86%",
          end: "bottom 40%",
          toggleActions: "play none none reverse",
        },
      });
    });
  }

  // Topbar "ativa" quando o usuário começa a rolar
  const topbar = document.querySelector(".topbar");
  if (topbar) {
    ScrollTrigger.create({
      trigger: document.body,
      start: "top top",
      end: "+=160",
      onEnter: () => topbar.classList.add("topbar--scrolled"),
      onLeaveBack: () => topbar.classList.remove("topbar--scrolled"),
    });
  }

  // Glow/acento do cards com scrub sutil
  const accents = [...document.querySelectorAll(".metric-card__accent")];
  accents.forEach((accent) => {
    const card = accent.closest(".metric-card");
    if (!card) return;
    gsap.fromTo(
      accent,
      { y: 14, opacity: 0.6 },
      {
        y: -6,
        opacity: 1,
        duration: 1,
        ease: "none",
        scrollTrigger: {
          trigger: card,
          start: "top 70%",
          end: "bottom 30%",
          scrub: true,
        },
      }
    );
  });

  ScrollTrigger.refresh(true);
}

function animateSidebarMenuActive(sectionId) {
  if (!window.gsap || shouldReduceMotion()) return;
  const activeLink = document.querySelector(`.sidebar__link[data-section="${sectionId}"]`);
  if (!activeLink) return;

  const indicator = activeLink.querySelector(".sidebar__link-indicator");
  const icon = activeLink.querySelector(".sidebar__link-icon");

  if (indicator) {
    gsap.fromTo(
      indicator,
      { opacity: 0, scaleX: 0.25, filter: "blur(22px) saturate(160%)" },
      {
        opacity: 1,
        scaleX: 1,
        filter: "blur(14px) saturate(160%)",
        duration: 0.55,
        ease: "power3.out",
      }
    );
  }

  if (icon) {
    gsap.fromTo(
      icon,
      { scale: 0.92, rotate: -4, transformOrigin: "50% 50%" },
      { scale: 1, rotate: 0, duration: 0.45, ease: "back.out(1.7)" }
    );
  }
}

function navigateToSection(sectionId) {
  document.querySelectorAll(".section").forEach((s) => {
    s.classList.remove("section--active");
  });
  const target = document.getElementById(`section-${sectionId}`);
  if (target) {
    target.classList.add("section--active");
    // Transição animada (entrada) para a seção
    if (window.gsap && window.ScrollTrigger && !shouldReduceMotion()) {
      const reduce = shouldReduceMotion();
      if (!reduce) {
        gsap.fromTo(
          target,
          { opacity: 0, y: 12, filter: "blur(8px)" },
          { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.45, ease: "power2.out" }
        );

        const sectionReveals = target.querySelectorAll(".gsap-card, .gsap-fade");
        if (sectionReveals.length) {
          gsap.fromTo(
            sectionReveals,
            { opacity: 0, y: 14, filter: "blur(10px)" },
            {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              duration: 0.55,
              ease: "power2.out",
              stagger: 0.06,
            }
          );
        }

        ScrollTrigger.refresh(true);
      }
    }
  }

  document.querySelectorAll(".sidebar__link").forEach((link) => {
    link.classList.toggle("sidebar__link--active", link.dataset.section === sectionId);
  });

  animateSidebarMenuActive(sectionId);

  const titles = sectionTitles[sectionId];
  if (titles) {
    const titleEl = document.getElementById("topbar-title");
    if (titleEl) {
      titleEl.querySelector("h1").textContent = titles.title;
      titleEl.querySelector("p").textContent = titles.subtitle;
    }
  }

  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebar-overlay");
  if (sidebar) sidebar.classList.remove("open");
  if (overlay) overlay.classList.remove("visible");

  // Centraliza a área principal para dar sensação de "navegação" real
  const main = document.getElementById("page-content");
  main?.scrollIntoView({ behavior: "smooth", block: "start" });
}

document.addEventListener("DOMContentLoaded", () => {
  initTopbarClock();
  initGsapScrollAnimations();
  const moedaFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

  const active = document.querySelector(".sidebar__link--active");
  if (active?.dataset?.section) animateSidebarMenuActive(active.dataset.section);

  const form = document.getElementById("cheque-form");
  const tipoEl = document.getElementById("tipo");

  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      registrarCheque();
    });
  }

  if (tipoEl) {
    tipoEl.addEventListener("change", () => {
      if (tipoEl.value !== "Saída") {
        state.saidaSourceIndex = null;
      }
      toggleSaidaFields();
    });
  }

  document.querySelectorAll(".sidebar__link").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      navigateToSection(link.dataset.section);
    });
  });

  document.querySelectorAll("[data-goto]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      navigateToSection(el.dataset.goto);
    });
  });

  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebar-overlay");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const sidebarToggle = document.getElementById("sidebar-toggle");

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener("click", () => {
      sidebar?.classList.add("open");
      overlay?.classList.add("visible");
    });
  }

  if (sidebarToggle) {
    sidebarToggle.addEventListener("click", () => {
      sidebar?.classList.remove("open");
      overlay?.classList.remove("visible");
    });
  }

  if (overlay) {
    overlay.addEventListener("click", () => {
      sidebar?.classList.remove("open");
      overlay.classList.remove("visible");
    });
  }

  const filtroTipo = document.getElementById("filtro-tipo");
  const filtroBusca = document.getElementById("filtro-busca");
  if (filtroTipo) filtroTipo.addEventListener("change", () => atualizaTabela());
  if (filtroBusca) filtroBusca.addEventListener("input", () => atualizaTabela());

  const btnLimpar = document.getElementById("btn-limpar-filtros");
  if (btnLimpar) {
    btnLimpar.addEventListener("click", () => {
      if (filtroTipo) filtroTipo.value = "Todos";
      if (filtroBusca) filtroBusca.value = "";
      atualizaTabela();
    });
  }

  const detailsOverlay = document.getElementById("details-overlay");
  const detailsClose = document.getElementById("details-close");
  const detailsCliente = document.getElementById("details-cliente");
  const detailsCheque = document.getElementById("details-cheque");
  const detailsValor = document.getElementById("details-valor");
  const detailsDestino = document.getElementById("details-destino");
  const detailsRecebedor = document.getElementById("details-recebedor");
  const detailsData = document.getElementById("details-data");

  const closeDetailsOverlay = () => {
    if (!detailsOverlay) return;
    detailsOverlay.classList.remove("details-overlay--open");
    detailsOverlay.setAttribute("aria-hidden", "true");
  };

  const openDetailsOverlay = (cheque) => {
    if (!detailsOverlay || !cheque) return;
    if (detailsCliente) detailsCliente.textContent = cheque.cliente || "-";
    if (detailsCheque) detailsCheque.textContent = cheque.numero || "-";
    if (detailsValor) detailsValor.textContent = moedaFormatter.format(Number(cheque.valor) || 0);
    if (detailsDestino) detailsDestino.textContent = cheque.destino || "-";
    if (detailsRecebedor) detailsRecebedor.textContent = cheque.recebedor || "-";
    if (detailsData) {
      detailsData.textContent = cheque.saidaRegistro
        ? new Date(cheque.saidaRegistro).toLocaleDateString("pt-BR")
        : "-";
    }

    detailsOverlay.classList.add("details-overlay--open");
    detailsOverlay.setAttribute("aria-hidden", "false");
  };

  detailsClose?.addEventListener("click", closeDetailsOverlay);
  detailsOverlay?.addEventListener("click", (event) => {
    if (event.target === detailsOverlay) closeDetailsOverlay();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeDetailsOverlay();
  });

  const corpoTabela = document.getElementById("corpo-tabela");
  if (corpoTabela) {
    corpoTabela.addEventListener("click", (event) => {
      const target = event.target;
      const btn = target.closest?.("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const tr = btn.closest("tr");
      if (!tr || tr.dataset.index == null) return;
      const index = Number(tr.dataset.index);
      if (Number.isNaN(index) || index < 0 || index >= state.cheques.length) return;

      if (action === "delete") {
        showConfirm("Deseja realmente excluir este registro?", () => {
          state.cheques.splice(index, 1);
          persistState();
          buildDatalist();
          atualizaTabela();
          atualizaResumo();
          atualizaDashboardTable();
          atualizaMetrics();
          showToast("Registro excluído com sucesso.", "success");
        });
      } else if (action === "edit") {
        const cheque = state.cheques[index];
        const form = document.getElementById("cheque-form");
        if (!cheque || !form) return;
        state.editingIndex = index;

        const valorInput = document.getElementById("valor");
        const tipoSelect = document.getElementById("tipo");
        const clienteInput = document.getElementById("cliente");
        const numeroInput = document.getElementById("numero");
        const vencimentoInput = document.getElementById("vencimento");
        const bancoInput = document.getElementById("banco");
        const agenciaInput = document.getElementById("agencia");
        const contaInput = document.getElementById("conta");
        const cpfInput = document.getElementById("cpf");
        const destinoInput = document.getElementById("destino");
        const recebedorInput = document.getElementById("recebedor");

        if (valorInput) valorInput.value = String(cheque.valor);
        if (tipoSelect) tipoSelect.value = cheque.status === "Saída" ? "Saída" : cheque.tipo;
        if (clienteInput) clienteInput.value = cheque.cliente || "";
        if (numeroInput) numeroInput.value = cheque.numero || "";
        if (vencimentoInput) vencimentoInput.value = cheque.vencimento || "";
        if (bancoInput) bancoInput.value = cheque.banco || "";
        if (agenciaInput) agenciaInput.value = cheque.agencia || "";
        if (contaInput) contaInput.value = cheque.conta || "";
        if (cpfInput) cpfInput.value = cheque.cpf || "";
        if (destinoInput) destinoInput.value = cheque.destino || "";
        if (recebedorInput) recebedorInput.value = cheque.recebedor || "";

        state.saidaSourceIndex = cheque.status === "Saída" ? index : null;
        toggleSaidaFields();
        navigateToSection("registrar");
      } else if (action === "details") {
        const cheque = state.cheques[index];
        if (!cheque) return;
        openDetailsOverlay(cheque);
      }
    });
  }

  const saidaChequesList = document.getElementById("saida-cheques-list");
  if (saidaChequesList) {
    saidaChequesList.addEventListener("click", (event) => {
      const target = event.target;
      const card = target.closest?.(".saida-cheque-card");
      if (!card || card.dataset.index == null) return;
      const index = Number(card.dataset.index);
      if (Number.isNaN(index) || index < 0 || index >= state.cheques.length) return;

      const cheque = state.cheques[index];
      const valorInput = document.getElementById("valor");
      const tipoSelect = document.getElementById("tipo");
      const clienteInput = document.getElementById("cliente");
      const numeroInput = document.getElementById("numero");
      const vencimentoInput = document.getElementById("vencimento");
      const bancoInput = document.getElementById("banco");
      const agenciaInput = document.getElementById("agencia");
      const contaInput = document.getElementById("conta");
      const cpfInput = document.getElementById("cpf");
      const destinoInput = document.getElementById("destino");
      const recebedorInput = document.getElementById("recebedor");

      if (valorInput) valorInput.value = String(cheque.valor);
      if (tipoSelect) tipoSelect.value = "Saída";
      if (clienteInput) clienteInput.value = cheque.cliente || "";
      if (numeroInput) numeroInput.value = cheque.numero || "";
      if (vencimentoInput) vencimentoInput.value = cheque.vencimento || "";
      if (bancoInput) bancoInput.value = cheque.banco || "";
      if (agenciaInput) agenciaInput.value = cheque.agencia || "";
      if (contaInput) contaInput.value = cheque.conta || "";
      if (cpfInput) cpfInput.value = cheque.cpf || "";
      if (destinoInput) destinoInput.value = "";
      if (recebedorInput) recebedorInput.value = "";
      state.saidaSourceIndex = index;

      toggleSaidaFields();
      document.getElementById("cheque-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
      showToast("Cheque de entrada carregado. Preencha destino e recebedor para registrar a saída.", "info");
    });
  }

  buildDatalist();
  toggleSaidaFields();
  atualizaTabela();
  atualizaResumo();
  atualizaDashboardTable();
  atualizaMetrics();
  atualizaChequesDisponiveisSaida();
  bindExportButton();
  initParticles();
});
