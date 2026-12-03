import { StatusPedido } from "../pedido/StatusPedido";

export type TipoModalidade = "ENTREGA" | "RETIRADA";

// Como o pedido chega até o cliente. Cada modalidade decide:
//  - quanto custa (taxa)
//  - quanto tempo a mais leva
//  - por quais etapas (status) o pedido passa
export abstract class Modalidade {
  abstract getTipo(): TipoModalidade;

  /** Taxa em centavos, calculada sobre o valor dos itens (já com desconto). */
  abstract calcularTaxa(valorItens: number): number;

  /** Minutos somados ao tempo de preparo. */
  abstract getTempoAdicional(): number;

  /** Sequência de status que o pedido percorre depois de confirmado. */
  abstract getFluxo(): StatusPedido[];

  abstract descrever(): string;
}
