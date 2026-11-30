import { Adicional } from "./Adicional";

export type Categoria = "PRATO" | "BEBIDA" | "COMBO";

export abstract class ItemCardapio {
  private disponivel = true;

  constructor(
    public readonly id: string,
    public readonly nome: string,
    protected readonly precoBase: number
  ) {
    if (!nome.trim()) {
      throw new Error("Todo item do cardápio precisa de um nome.");
    }

    if (precoBase <= 0) {
      throw new Error(`O item "${nome}" precisa ter preço maior que zero.`);
    }
  }

  abstract getCategoria(): Categoria;

  abstract getPreco(): number;

  abstract getTempoPreparo(): number;

  abstract getDescricao(): string;

  aceitaAdicional(_adicional: Adicional): boolean {
    return false;
  }

  estaDisponivel(): boolean {
    return this.disponivel;
  }

  marcarIndisponivel(): void {
    this.disponivel = false;
  }

  marcarDisponivel(): void {
    this.disponivel = true;
  }
}
