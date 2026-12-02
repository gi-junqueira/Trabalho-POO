import { Adicional } from "../cardapio/Adicional";
import { ItemCardapio } from "../cardapio/ItemCardapio";

const MAXIMO_ADICIONAIS = 3;
const MAXIMO_QUANTIDADE = 20;

export class ItemPedido {
  private readonly adicionais: Adicional[];

  constructor(
    public readonly item: ItemCardapio,
    public readonly quantidade: number,
    adicionais: Adicional[] = []
  ) {
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > MAXIMO_QUANTIDADE) {
      throw new Error(`Quantidade deve ser um número inteiro entre 1 e ${MAXIMO_QUANTIDADE}.`);
    }

    if (adicionais.length > MAXIMO_ADICIONAIS) {
      throw new Error(`Cada item aceita no máximo ${MAXIMO_ADICIONAIS} adicionais.`);
    }

    for (const adicional of adicionais) {
      if (!item.aceitaAdicional(adicional)) {
        throw new Error(`"${adicional.nome}" não pode ser adicionado em "${item.nome}".`);
      }
    }

    const ids = adicionais.map(a => a.id);
    if (new Set(ids).size !== ids.length) {
      throw new Error("O mesmo adicional não pode ser escolhido duas vezes no mesmo item.");
    }

    this.adicionais = [...adicionais];
  }

  getAdicionais(): readonly Adicional[] {
    return this.adicionais;
  }

  getPrecoUnitario(): number {
    const totalAdicionais = this.adicionais.reduce((soma, a) => soma + a.preco, 0);
    return this.item.getPreco() + totalAdicionais;
  }

  getSubtotal(): number {
    return this.getPrecoUnitario() * this.quantidade;
  }

  descrever(): string {
    const extras = this.adicionais.map(a => ` + ${a.nome}`).join("");
    return `${this.quantidade}x ${this.item.nome}${extras}`;
  }
}
