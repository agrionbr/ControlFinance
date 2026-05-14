export const formatBRL = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const maskMoney = (n: number, hide: boolean) => (hide ? "R$ ••••" : formatBRL(n));
