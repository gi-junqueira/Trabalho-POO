import { ItemPedido } from "../pedido/ItemPedido";
import { Promocao } from "./Promocao";

/** Ex.: "Leve 3 Refrigerantes, pague 2". */
export class PromocaoLevePague implements Promocao {
  readonly descricao: string;

  constructor(
    private readonly itemId: string,
    nomeItem: string,
    private readonly leve: number,
    private readonly pague: number
  ) {
    if (pague >= leve) {
      throw new Error("Na promoção leve/pague, 'pague' deve ser menor que 'leve'.");
    }

    this.descricao = `Leve ${leve} ${nomeItem}, pague ${pague}`;
  }

  calcularDesconto(itens: readonly ItemPedido[]): number {
    const doItem = itens.filter(i => i.item.id === this.itemId);
    const quantidade = doItem.reduce((soma, i) => soma + i.quantidade, 0);

    if (doItem.length === 0) {
      return 0;
    }

    const grupos = Math.floor(quantidade / this.leve);
    const unidadesGratis = grupos * (this.leve - this.pague);

    return unidadesGratis * doItem[0].item.getPreco();
  }
}
