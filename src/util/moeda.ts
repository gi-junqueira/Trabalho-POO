export function formatarReais(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

export function reaisParaCentavos(texto: string): number {
  const valor = Number(texto.trim().replace(",", "."));

  if (!Number.isFinite(valor) || valor < 0) {
    throw new Error(`Valor inválido: "${texto}".`);
  }

  return Math.round(valor * 100);
}

export function porcentagem(centavos: number, percentual: number): number {
  return Math.round((centavos * percentual) / 100);
}
