import { StatusPedido } from "../pedido/StatusPedido";

export type TipoModalidade = "ENTREGA" | "RETIRADA";

// entrega ou retirada. cada uma define taxa, tempo extra e os status que o pedido percorre
export abstract class Modalidade {
  abstract getTipo(): TipoModalidade;

  // taxa em centavos, sobre o valor já com desconto
  abstract calcularTaxa(valorItens: number): number;

  // minutos a mais além do preparo
  abstract getTempoAdicional(): number;

  // status pelos quais o pedido passa depois de confirmado
  abstract getFluxo(): StatusPedido[];

  abstract descrever(): string;
}
