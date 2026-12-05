import { formatarReais } from "../../util/moeda";
import { FormaPagamento, TipoPagamento } from "./FormaPagamento";

export class CartaoCredito extends FormaPagamento {
  static readonly MAXIMO_PARCELAS = 3;
  static readonly VALOR_MINIMO_PARCELAR = 6000;

  constructor(public readonly parcelas: number = 1) {
    super();

    if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > CartaoCredito.MAXIMO_PARCELAS) {
      throw new Error(`Parcelamento permitido: de 1 a ${CartaoCredito.MAXIMO_PARCELAS} vezes.`);
    }
  }

  getTipo(): TipoPagamento {
    return "CARTAO";
  }

  override validar(total: number): void {
    if (this.parcelas > 1 && total < CartaoCredito.VALOR_MINIMO_PARCELAR) {
      throw new Error(
        `Parcelamento só para pedidos a partir de ${formatarReais(CartaoCredito.VALOR_MINIMO_PARCELAR)}.`
      );
    }
  }

  descrever(): string {
    return this.parcelas === 1
      ? "Cartão de crédito à vista"
      : `Cartão de crédito em ${this.parcelas}x sem juros`;
  }
}
