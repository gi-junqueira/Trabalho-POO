import { porcentagem } from "../../util/moeda";
import { Categoria, ItemCardapio } from "./ItemCardapio";

export class Combo extends ItemCardapio {
  private readonly itens: ItemCardapio[];

  constructor(
    id: string,
    nome: string,
    itens: ItemCardapio[],
    private readonly percentualDesconto: number
  ) {
    super(id, nome, Combo.somarPrecos(nome, itens));

    if (percentualDesconto <= 0 || percentualDesconto >= 100) {
      throw new Error(`O desconto do combo "${nome}" deve estar entre 0% e 100%.`);
    }

    this.itens = [...itens];
  }

  private static somarPrecos(nome: string, itens: ItemCardapio[]): number {
    if (itens.length < 2) {
      throw new Error(`O combo "${nome}" precisa de pelo menos 2 itens.`);
    }

    return itens.reduce((soma, item) => soma + item.getPreco(), 0);
  }

  getCategoria(): Categoria {
    return "COMBO";
  }

  getPreco(): number {
    return this.precoBase - porcentagem(this.precoBase, this.percentualDesconto);
  }

  getTempoPreparo(): number {
    return Math.max(...this.itens.map(item => item.getTempoPreparo()));
  }

  override estaDisponivel(): boolean {
    return super.estaDisponivel() && this.itens.every(item => item.estaDisponivel());
  }

  getItens(): readonly ItemCardapio[] {
    return this.itens;
  }

  getDescricao(): string {
    const nomes = this.itens.map(item => item.nome).join(" + ");
    return `${this.nome}: ${nomes} (${this.percentualDesconto}% off)`;
  }
}
