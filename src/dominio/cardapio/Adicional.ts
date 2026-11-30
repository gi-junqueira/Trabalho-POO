export class Adicional {
  constructor(
    public readonly id: string,
    public readonly nome: string,
    public readonly preco: number
  ) {
    if (preco < 0) {
      throw new Error(`O adicional "${nome}" não pode ter preço negativo.`);
    }
  }
}
