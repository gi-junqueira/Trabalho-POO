import { formatarReais } from "../../util/moeda";
import { FormaPagamento, TipoPagamento } from "./FormaPagamento";

export class PagamentoDinheiro extends FormaPagamento {
  constructor(public readonly valorEntregue: number) {
    super();

    if (!(valorEntregue > 0)) {
      throw new Error("Informe quanto o cliente vai pagar em dinheiro.");
    }
  }

  getTipo(): TipoPagamento {
    return "DINHEIRO";
  }

  override validar(total: number): void {
    if (this.valorEntregue < total) {
      throw new Error(
        `Valor em dinheiro insuficiente: total ${formatarReais(total)}, ` +
          `cliente informou ${formatarReais(this.valorEntregue)}.`
      );
    }
  }

  calcularTroco(total: number): number {
    this.validar(total);
    return this.valorEntregue - total;
  }

  descrever(): string {
    return `Dinheiro (paga com ${formatarReais(this.valorEntregue)})`;
  }
}
