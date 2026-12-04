import { ItemPedido } from "../pedido/ItemPedido";

// INTERFACE: um "contrato". Qualquer classe que tenha estes membros é uma Promocao.
// A calculadora de preço só conhece este contrato, não as promoções concretas —
// então dá para criar uma promoção nova sem mexer em nenhuma outra classe.
export interface Promocao {
  readonly descricao: string;

  /** Quanto de desconto esta promoção dá para estes itens (em centavos). 0 = não se aplica. */
  calcularDesconto(itens: readonly ItemPedido[], subtotal: number): number;
}
