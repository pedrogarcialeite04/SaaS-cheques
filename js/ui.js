import { state } from "./state.js";
import { formataDataBR, formataCurrency } from "./helpers.js";

function getTipoVisual(cheque) {
  if (cheque.status === "Saída") return "Saída";
  return cheque.tipo === "Saída" ? "Saída" : "Entrada";
}

export function buildDatalist() {
  const datalist = document.getElementById("cheque-numeros");
  if (!datalist) return;
  datalist.innerHTML = "";
  [...new Set(state.cheques.map((c) => c.numero).filter(Boolean))].forEach((num) => {
    const option = document.createElement("option");
    option.value = num;
    datalist.appendChild(option);
  });
}

export function toggleSaidaFields() {
  const tipo = document.getElementById("tipo");
  if (!tipo) return;
  const isSaida = tipo.value === "Saída";
  document.querySelectorAll(".saida").forEach((el) => {
    el.style.display = isSaida ? "flex" : "none";
    const input = el.querySelector("input");
    if (input) input.required = isSaida;
  });

  const saidaContainer = document.getElementById("saida-cheques-container");
  if (saidaContainer) {
    saidaContainer.classList.toggle("saida-cheques--visible", isSaida);
  }

  if (isSaida) {
    atualizaChequesDisponiveisSaida();
  }
}

function applyFilters(cheques, searchTerm, typeFilter) {
  const normalized = (searchTerm || "").trim().toLowerCase();
  return cheques.filter((cheque) => {
    const tipoVisual = getTipoVisual(cheque);
    const typeMatches = typeFilter === "Todos" || !typeFilter ? true : tipoVisual === typeFilter;
    const searchMatches =
      !normalized ||
      [cheque.cliente, cheque.numero, cheque.banco, cheque.recebedor, cheque.destino]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(normalized));
    return typeMatches && searchMatches;
  });
}

function createTipoBadge(tipo) {
  const span = document.createElement("span");
  span.className = `tipo-badge tipo-badge--${tipo === "Entrada" ? "entrada" : "saida"}`;
  span.textContent = tipo;
  return span;
}

function createCell(label, text) {
  const td = document.createElement("td");
  td.dataset.label = label;
  td.textContent = text;
  return td;
}

export function atualizaMetrics() {
  const total = state.cheques.length;
  const entradas = state.cheques
    .filter((c) => getTipoVisual(c) === "Entrada")
    .reduce((a, c) => a + c.valor, 0);
  const saidas = state.cheques
    .filter((c) => getTipoVisual(c) === "Saída")
    .reduce((a, c) => a + c.valor, 0);
  const saldo = entradas - saidas;

  const metricTotal = document.getElementById("metric-total");
  const metricEntradas = document.getElementById("metric-entradas");
  const metricSaidas = document.getElementById("metric-saidas");
  const metricSaldo = document.getElementById("metric-saldo");

  if (metricTotal) metricTotal.textContent = total;
  if (metricEntradas) metricEntradas.textContent = formataCurrency(entradas);
  if (metricSaidas) metricSaidas.textContent = formataCurrency(saidas);
  if (metricSaldo) metricSaldo.textContent = formataCurrency(saldo);

  const countEl = document.getElementById("registros-count");
  if (countEl) countEl.textContent = `${total} cheque${total !== 1 ? "s" : ""}`;
}

export function atualizaResumo() {
  const summary = document.getElementById("summary");
  if (!summary) return;
  const entradas = state.cheques
    .filter((c) => getTipoVisual(c) === "Entrada")
    .reduce((a, c) => a + c.valor, 0);
  const saidas = state.cheques
    .filter((c) => getTipoVisual(c) === "Saída")
    .reduce((a, c) => a + c.valor, 0);
  summary.innerHTML =
    state.cheques.length === 0
      ? "<span>Nenhum cheque registrado ainda.</span>"
      : `<span>Registros: ${state.cheques.length}</span><span>Entrada: ${formataCurrency(entradas)}</span><span>Saída: ${formataCurrency(saidas)}</span><span>Saldo: ${formataCurrency(entradas - saidas)}</span>`;
}

export function atualizaChequesDisponiveisSaida() {
  const list = document.getElementById("saida-cheques-list");
  const meta = document.getElementById("saida-cheques-meta");
  if (!list || !meta) return;

  const disponiveis = state.cheques.filter((c) => getTipoVisual(c) === "Entrada");
  list.innerHTML = "";

  if (disponiveis.length === 0) {
    const empty = document.createElement("div");
    empty.className = "saida-cheques__empty";
    empty.innerHTML = `
      <span>Nenhum cheque de entrada disponível para saída.</span>
    `;
    list.appendChild(empty);
    meta.textContent = "";
    return;
  }

  meta.textContent = `${disponiveis.length} cheque${disponiveis.length !== 1 ? "s" : ""} de entrada`;

  disponiveis.forEach((cheque) => {
    const index = state.cheques.indexOf(cheque);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "saida-cheque-card";
    if (index !== -1) {
      card.dataset.index = String(index);
    }

    card.innerHTML = `
      <div class="saida-cheque-card__top">
        <span class="saida-cheque-card__valor">${formataCurrency(cheque.valor)}</span>
        <span class="saida-cheque-card__numero">Cheque ${cheque.numero || "-"}</span>
      </div>
      <div class="saida-cheque-card__middle">
        <span class="saida-cheque-card__cliente">${cheque.cliente || "Cliente não informado"}</span>
        <span class="saida-cheque-card__banco">${cheque.banco || ""}</span>
      </div>
      <div class="saida-cheque-card__bottom">
        <span>Venc. ${formataDataBR(cheque.vencimento)}</span>
        <span class="saida-cheque-card__cta">Usar para saída</span>
      </div>
    `;

    list.appendChild(card);
  });
}

export function atualizaDashboardTable() {
  const corpo = document.getElementById("corpo-dashboard");
  if (!corpo) return;

  corpo.innerHTML = "";
  const recent = state.cheques.slice(0, 5);

  if (recent.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = '<td class="no-data" colspan="6">Nenhum registro ainda.</td>';
    corpo.appendChild(tr);
    return;
  }

  recent.forEach((cheque) => {
    const tr = document.createElement("tr");
    const tipeTd = document.createElement("td");
    tipeTd.dataset.label = "Tipo";
    tipeTd.appendChild(createTipoBadge(cheque.tipo));

    tr.innerHTML = `
      <td data-label="Data">${formataDataBR(cheque.registro)}</td>
      <td data-label="Valor"><strong>${formataCurrency(cheque.valor)}</strong></td>
    `;
    tr.appendChild(tipeTd);
    const rest = createCell("Cliente", cheque.cliente);
    tr.appendChild(rest);
    const numTd = createCell("Nº Cheque", cheque.numero);
    numTd.style.fontFamily = "'Inter', monospace";
    numTd.style.fontSize = "13px";
    tr.appendChild(numTd);
    const vencTd = createCell("Vencimento", formataDataBR(cheque.vencimento));
    tr.appendChild(vencTd);

    corpo.appendChild(tr);

    if (window.gsap) {
      gsap.from(tr, { duration: 0.25, opacity: 0, y: 8 });
    }
  });
}

export function atualizaTabela() {
  const corpo = document.getElementById("corpo-tabela");
  if (!corpo) return;
  const typeFilter = document.getElementById("filtro-tipo")?.value || "Todos";
  const searchTerm = document.getElementById("filtro-busca")?.value || "";
  const filtered = applyFilters(state.cheques, searchTerm, typeFilter);

  corpo.innerHTML = "";
  if (filtered.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = '<td class="no-data" colspan="9">Nenhum registro encontrado.</td>';
    corpo.appendChild(tr);
    return;
  }

  filtered.forEach((cheque) => {
    const tr = document.createElement("tr");
    const index = state.cheques.indexOf(cheque);
    if (index !== -1) {
      tr.dataset.index = String(index);
    }

    const dataTd = createCell("Data", formataDataBR(cheque.registro));
    tr.appendChild(dataTd);

    const valorTd = document.createElement("td");
    valorTd.dataset.label = "Valor";
    valorTd.innerHTML = `<strong>${formataCurrency(cheque.valor)}</strong>`;
    tr.appendChild(valorTd);

    const tipoVisual = getTipoVisual(cheque);
    const tipoTd = document.createElement("td");
    tipoTd.dataset.label = "Tipo";
    tipoTd.appendChild(createTipoBadge(tipoVisual));
    tr.appendChild(tipoTd);

    const clienteTd = createCell("Cliente", cheque.cliente);
    tr.appendChild(clienteTd);

    const numeroTd = createCell("Nº Cheque", cheque.numero);
    numeroTd.style.fontFamily = "'Inter', monospace";
    tr.appendChild(numeroTd);

    const vencTd = createCell("Vencimento", formataDataBR(cheque.vencimento));
    tr.appendChild(vencTd);

    const statusTd = document.createElement("td");
    statusTd.dataset.label = "Status";
    statusTd.appendChild(createTipoBadge(tipoVisual === "Saída" ? "Saída" : "Entrada"));
    tr.appendChild(statusTd);

    const actionsTd = document.createElement("td");
    actionsTd.dataset.label = "Ações";
    actionsTd.className = "table-actions";
    actionsTd.innerHTML = `
      <button type="button" class="table-action table-action--more" data-action="details" title="Ver detalhes da saída">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="1.4" />
          <circle cx="19" cy="12" r="1.4" />
          <circle cx="5" cy="12" r="1.4" />
        </svg>
      </button>
      <button type="button" class="table-action table-action--edit" data-action="edit" title="Editar registro">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
        </svg>
      </button>
      <button type="button" class="table-action table-action--delete" data-action="delete" title="Excluir registro">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
        </svg>
      </button>
    `;
    tr.appendChild(actionsTd);

    corpo.appendChild(tr);

    if (window.gsap) {
      gsap.from(tr, { duration: 0.25, opacity: 0, y: 8 });
    }
  });
}
