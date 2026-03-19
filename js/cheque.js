import { state, persistState } from "./state.js";
import { buildDatalist, atualizaTabela, atualizaResumo, atualizaDashboardTable, atualizaMetrics, toggleSaidaFields } from "./ui.js";
import { showMessage } from "./helpers.js";

export function registrarCheque() {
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
  const form = document.getElementById("cheque-form");

  if (
    !valorInput?.value ||
    !tipoSelect?.value ||
    !clienteInput?.value ||
    !numeroInput?.value ||
    !vencimentoInput?.value ||
    !bancoInput?.value ||
    !agenciaInput?.value ||
    !contaInput?.value ||
    !cpfInput?.value
  ) {
    showMessage("Preencha todos os campos obrigatórios.", false);
    return;
  }

  const valor = Number(valorInput.value);
  if (Number.isNaN(valor) || valor <= 0) {
    showMessage("Valor deve ser maior que zero.", false);
    return;
  }

  if (
    tipoSelect.value === "Saída" &&
    (!destinoInput.value || !recebedorInput.value)
  ) {
    showMessage("Para saída, informe destino e recebedor.", false);
    return;
  }

  const baseData = {
    valor,
    tipo: tipoSelect.value,
    cliente: clienteInput.value.trim(),
    numero: numeroInput.value.trim(),
    vencimento: vencimentoInput.value,
    banco: bancoInput.value.trim(),
    agencia: agenciaInput.value.trim(),
    conta: contaInput.value.trim(),
    cpf: cpfInput.value.trim(),
    destino: destinoInput.value.trim(),
    recebedor: recebedorInput.value.trim(),
  };

  if (tipoSelect.value === "Saída") {
    const selectedIndex = typeof state.saidaSourceIndex === "number" ? state.saidaSourceIndex : -1;
    const byNumeroIndex = state.cheques.findIndex(
      (c) => c.numero === baseData.numero && c.status !== "Saída"
    );
    const sourceIndex =
      selectedIndex >= 0 && selectedIndex < state.cheques.length ? selectedIndex : byNumeroIndex;

    if (sourceIndex < 0) {
      showMessage("Selecione um cheque de entrada disponível para registrar a saída.", false);
      return;
    }

    const sourceCheque = state.cheques[sourceIndex];
    state.cheques[sourceIndex] = {
      ...sourceCheque,
      status: "Saída",
      destino: baseData.destino,
      recebedor: baseData.recebedor,
      saidaRegistro: new Date().toISOString(),
    };
  } else if (typeof state.editingIndex === "number" && state.editingIndex >= 0 && state.editingIndex < state.cheques.length) {
    const original = state.cheques[state.editingIndex];
    state.cheques[state.editingIndex] = {
      ...original,
      ...baseData,
      status: baseData.tipo === "Entrada" ? "Entrada" : original.status || "Entrada",
    };
  } else {
    state.cheques.unshift({
      registro: new Date().toISOString(),
      ...baseData,
      status: baseData.tipo,
    });
  }

  persistState();
  state.editingIndex = null;
  state.saidaSourceIndex = null;
  buildDatalist();
  atualizaTabela();
  atualizaResumo();
  atualizaDashboardTable();
  atualizaMetrics();
  showMessage("Cheque registrado com sucesso!");

  form?.reset();
  toggleSaidaFields();
}
