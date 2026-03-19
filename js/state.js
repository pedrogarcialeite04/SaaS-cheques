export const STORAGE_KEY = "cheques-controle";
export const state = {
  cheques: JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"),
  editingIndex: null,
  saidaSourceIndex: null,
};

export function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cheques));
}
