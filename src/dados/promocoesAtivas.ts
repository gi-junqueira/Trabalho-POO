import { PromocaoCategoria } from "../dominio/promocao/PromocaoCategoria";
import { PromocaoLevePague } from "../dominio/promocao/PromocaoLevePague";
import { Promocao } from "../dominio/promocao/Promocao";
import { PromocaoValorMinimo } from "../dominio/promocao/PromocaoValorMinimo";

export function criarPromocoesAtivas(): Promocao[] {
  return [
    new PromocaoValorMinimo(10, 8000), // 10% acima de R$ 80,00
    new PromocaoLevePague("refri", "Refrigerantes lata", 3, 2),
    new PromocaoCategoria("COMBO", 5)
  ];
}
