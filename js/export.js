import { state } from "./state.js";
import { showToast } from "./helpers.js";

function chequesToCsv(cheques) {
  const header = [
    "Data de Registro",
    "Valor",
    "Tipo",
    "Cliente",
    "Número",
    "Vencimento",
    "Banco",
    "Agência",
    "Conta",
    "CPF",
    "Destino",
    "Recebedor",
  ];

  const rows = cheques.map((c) => [
    c.registro,
    c.valor.toFixed(2),
    c.tipo,
    c.cliente,
    c.numero,
    c.vencimento,
    c.banco,
    c.agencia,
    c.conta,
    c.cpf,
    c.destino || "",
    c.recebedor || "",
  ]);

  const all = [header, ...rows];
  return all
    .map((cols) =>
      cols
        .map((value) => {
          const str = String(value ?? "");
          const needsQuotes = /[",;\n]/.test(str);
          const escaped = str.replace(/"/g, '""');
          return needsQuotes ? `"${escaped}"` : escaped;
        })
        .join(";")
    )
    .join("\n");
}

export function bindExportButton() {
  const btn = document.getElementById("btn-exportar");
  if (!btn) return;

  btn.addEventListener("click", () => {
    if (!state.cheques.length) {
      showToast("Nenhum cheque para exportar.", "warning");
      return;
    }

    const csv = chequesToCsv(state.cheques);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "cheques-export.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });
}

