import { Categoria, ItemCardapio } from "./ItemCardapio";

export class Bebida extends ItemCardapio {
  constructor(
    id: string,
    nome: string,
    preco: number,
    private readonly volumeMl: number
  ) {
    super(id, nome, preco);

    if (volumeMl <= 0) {
      throw new Error(`A bebida "${nome}" precisa ter volume.`);
    }
  }

  getCategoria(): Categoria {
    return "BEBIDA";
  }

  getPreco(): number {
    return this.precoBase;
  }

  getTempoPreparo(): number {
    return 1;
  }

  getDescricao(): string {
    return `${this.nome} ${this.volumeMl}ml`;
  }
}
