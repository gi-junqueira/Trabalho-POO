import { Modalidade } from "../entrega/Modalidade";
import { FormaPagamento } from "../pagamento/FormaPagamento";
import { Promocao } from "../promocao/Promocao";
import { ItemPedido } from "./ItemPedido";

// valores do pedido, tudo em centavos
export interface ResumoValores {
  subtotal: number;
  desconto: number;
  promocaoAplicada: string | null;
  taxaEntrega: number;
  ajustePagamento: number; // negativo quando é desconto (Pix)
  total: number;
}

// ordem: subtotal -> melhor promoção (não acumulam) -> taxa de entrega -> ajuste do pagamento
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
      // cada promoção calcula o desconto do seu jeito
      const desconto = Math.min(promocao.calcularDesconto(itens, subtotal), subtotal);

      if (desconto > melhor.desconto) {
        melhor = { desconto, promocao };
      }
    }

    return melhor;
  }
}
