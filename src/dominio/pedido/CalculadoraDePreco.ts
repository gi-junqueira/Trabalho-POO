import { Modalidade } from "../entrega/Modalidade";
import { FormaPagamento } from "../pagamento/FormaPagamento";
import { Promocao } from "../promocao/Promocao";
import { ItemPedido } from "./ItemPedido";

/** Fotografia dos valores de um pedido. Todos os valores em centavos. */
export interface ResumoValores {
  subtotal: number;
  desconto: number;
  promocaoAplicada: string | null;
  taxaEntrega: number;
  ajustePagamento: number; // negativo = desconto do Pix
  total: number;
}

// Responsável por UMA coisa: calcular o valor final.
// Ordem do cálculo:
//   1) subtotal dos itens
//   2) desconto da MELHOR promoção (promoções não acumulam)
//   3) taxa de entrega (calculada sobre o valor já com desconto)
//   4) ajuste da forma de pagamento (ex.: 5% off no Pix)
export class CalculadoraDePreco {
  constructor(private readonly promocoes: Promocao[]) {}

  calcular(
    itens: readonly ItemPedido[],
    modalidade: Modalidade,
    pagamento?: FormaPagamento
  ): ResumoValores {
    const subtotal = itens.reduce((soma, item) => soma + item.getSubtotal(), 0);

    const { desconto, promocao } = this.escolherMelhorPromocao(itens, subtotal);
    const valorItens = subtotal - desconto;

    const taxaEntrega = modalidade.calcularTaxa(valorItens);
    const valorAntesDoPagamento = valorItens + taxaEntrega;

    const ajustePagamento = pagamento ? pagamento.calcularAjuste(valorAntesDoPagamento) : 0;

    return {
      subtotal,
      desconto,
      promocaoAplicada: promocao?.descricao ?? null,
      taxaEntrega,
      ajustePagamento,
      total: valorAntesDoPagamento + ajustePagamento
    };
  }

  private escolherMelhorPromocao(
    itens: readonly ItemPedido[],
    subtotal: number
  ): { desconto: number; promocao: Promocao | null } {
    let melhor: { desconto: number; promocao: Promocao | null } = { desconto: 0, promocao: null };

    for (const promocao of this.promocoes) {
      // POLIMORFISMO via interface: cada promoção calcula do seu jeito.
      const desconto = Math.min(promocao.calcularDesconto(itens, subtotal), subtotal);

      if (desconto > melhor.desconto) {
        melhor = { desconto, promocao };
      }
    }

    return melhor;
  }
}
