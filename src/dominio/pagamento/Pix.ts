import { porcentagem } from "../../util/moeda";
import { FormaPagamento, TipoPagamento } from "./FormaPagamento";

export class Pix extends FormaPagamento {
  static readonly PERCENTUAL_DESCONTO = 5;

  getTipo(): TipoPagamento {
    return "PIX";
  }

  override calcularAjuste(valor: number): number {
    return -porcentagem(valor, Pix.PERCENTUAL_DESCONTO);
  }

  descrever(): string {
    return `Pix (${Pix.PERCENTUAL_DESCONTO}% de desconto)`;
  }
}
