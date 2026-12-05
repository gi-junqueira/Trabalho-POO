export type TipoPagamento = "PIX" | "CARTAO" | "DINHEIRO";

export abstract class FormaPagamento {
  abstract getTipo(): TipoPagamento;

  abstract descrever(): string;

  calcularAjuste(_valor: number): number {
    return 0;
  }

  validar(_total: number): void {}
}
