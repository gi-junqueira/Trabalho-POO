import { ItemPedido } from "../pedido/ItemPedido";

// a calculadora só conhece essa interface, então dá para criar promoção nova sem mexer em nada
export interface Promocao {
  readonly descricao: string;

  // desconto em centavos (0 se não se aplica)
  calcularDesconto(itens: readonly ItemPedido[], subtotal: number): number;
}
