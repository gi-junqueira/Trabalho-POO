import { formatarReais, porcentagem } from "../../util/moeda";
import { ItemPedido } from "../pedido/ItemPedido";
import { Promocao } from "./Promocao";

// ex: 10% off acima de R$ 80
export class PromocaoValorMinimo implements Promocao {
  readonly descricao: string;

  constructor(
    private readonly percentual: number,
    private readonly valorMinimo: number
  ) {
    this.descricao = `${percentual}% off em pedidos a partir de ${formatarReais(valorMinimo)}`;
  }

  calcularDesconto(_itens: readonly ItemPedido[], subtotal: number): number {
    if (subtotal < this.valorMinimo) {
      return 0;
    }

    return porcentagem(subtotal, this.percentual);
  }
}
