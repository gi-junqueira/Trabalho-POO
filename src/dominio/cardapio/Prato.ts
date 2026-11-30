import { Adicional } from "./Adicional";
import { Categoria, ItemCardapio } from "./ItemCardapio";

export class Prato extends ItemCardapio {
  constructor(
    id: string,
    nome: string,
    preco: number,
    private readonly tempoPreparo: number,
    private readonly adicionaisPermitidos: Adicional[] = []
  ) {
    super(id, nome, preco);

    if (tempoPreparo <= 0) {
      throw new Error(`O prato "${nome}" precisa ter tempo de preparo.`);
    }
  }

  getCategoria(): Categoria {
    return "PRATO";
  }

  getPreco(): number {
    return this.precoBase;
  }

  getTempoPreparo(): number {
    return this.tempoPreparo;
  }

  getAdicionaisPermitidos(): readonly Adicional[] {
    return this.adicionaisPermitidos;
  }

  override aceitaAdicional(adicional: Adicional): boolean {
    return this.adicionaisPermitidos.some(
      permitido => permitido.id === adicional.id
    );
  }

  getDescricao(): string {
    return `${this.nome} (preparo ~${this.tempoPreparo} min)`;
  }
}
