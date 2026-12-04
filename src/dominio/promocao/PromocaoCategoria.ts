import { porcentagem } from "../../util/moeda";
import { Categoria } from "../cardapio/ItemCardapio";
import { ItemPedido } from "../pedido/ItemPedido";
import { Promocao } from "./Promocao";

/** Ex.: "15% off em todos os combos". */
export class PromocaoCategoria implements Promocao {
  readonly descricao: string;

  constructor(
    private readonly categoria: Categoria,
    private readonly percentual: number
  ) {
    this.descricao = `${percentual}% off em ${categoria.toLowerCase()}s`;
  }

  calcularDesconto(itens: readonly ItemPedido[]): number {
    const valorDaCategoria = itens
      .filter(i => i.item.getCategoria() === this.categoria)
      .reduce((soma, i) => soma + i.getSubtotal(), 0);

    return porcentagem(valorDaCategoria, this.percentual);
  }
}
