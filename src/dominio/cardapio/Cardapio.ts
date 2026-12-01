import { Adicional } from "./Adicional";
import { Categoria, ItemCardapio } from "./ItemCardapio";

export class Cardapio {
  private readonly itens = new Map<string, ItemCardapio>();
  private readonly adicionais = new Map<string, Adicional>();

  adicionarItem(item: ItemCardapio): void {
    if (this.itens.has(item.id)) {
      throw new Error(`Já existe um item com o código "${item.id}".`);
    }

    this.itens.set(item.id, item);
  }

  adicionarAdicional(adicional: Adicional): void {
    if (this.adicionais.has(adicional.id)) {
      throw new Error(`Já existe um adicional com o código "${adicional.id}".`);
    }

    this.adicionais.set(adicional.id, adicional);
  }

  buscarItem(id: string): ItemCardapio {
    const item = this.itens.get(id);

    if (!item) {
      throw new Error(`Item "${id}" não existe no cardápio.`);
    }

    return item;
  }

  buscarAdicional(id: string): Adicional {
    const adicional = this.adicionais.get(id);

    if (!adicional) {
      throw new Error(`Adicional "${id}" não existe no cardápio.`);
    }

    return adicional;
  }

  listarItens(): ItemCardapio[] {
    return [...this.itens.values()];
  }

  listarDisponiveis(): ItemCardapio[] {
    return this.listarItens().filter(item => item.estaDisponivel());
  }

  listarPorCategoria(categoria: Categoria): ItemCardapio[] {
    return this.listarDisponiveis().filter(
      item => item.getCategoria() === categoria
    );
  }
}
