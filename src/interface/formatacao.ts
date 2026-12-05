import { Cardapio } from "../dominio/cardapio/Cardapio";
import { Categoria, ItemCardapio } from "../dominio/cardapio/ItemCardapio";
import { PagamentoDinheiro } from "../dominio/pagamento/PagamentoDinheiro";
import { CalculadoraDePreco, ResumoValores } from "../dominio/pedido/CalculadoraDePreco";
import { Pedido } from "../dominio/pedido/Pedido";
import { StatusPedido } from "../dominio/pedido/StatusPedido";
import { formatarReais } from "../util/moeda";

const NOMES_STATUS: Record<StatusPedido, string> = {
  [StatusPedido.RASCUNHO]: "📝 Rascunho",
  [StatusPedido.CONFIRMADO]: "✅ Confirmado",
  [StatusPedido.EM_PREPARO]: "🍳 Em preparo",
  [StatusPedido.PRONTO]: "🛎️  Pronto",
  [StatusPedido.SAIU_PARA_ENTREGA]: "🛵 Saiu para entrega",
  [StatusPedido.ENTREGUE]: "📦 Entregue",
  [StatusPedido.CANCELADO]: "❌ Cancelado"
};

const NOMES_CATEGORIA: Record<Categoria, string> = {
  PRATO: "PRATOS",
  BEBIDA: "BEBIDAS",
  COMBO: "COMBOS"
};

export function nomeStatus(status: StatusPedido): string {
  return NOMES_STATUS[status];
}

export function formatarCardapio(cardapio: Cardapio): { texto: string; itens: ItemCardapio[] } {
  const linhas: string[] = [];
  const itens: ItemCardapio[] = [];

  for (const categoria of ["PRATO", "BEBIDA", "COMBO"] as Categoria[]) {
    linhas.push(`\n  ${NOMES_CATEGORIA[categoria]}`);

    for (const item of cardapio.listarPorCategoria(categoria)) {
      itens.push(item);
      const numero = String(itens.length).padStart(2);
      const preco = formatarReais(item.getPreco()).padStart(10);
      linhas.push(`  ${numero}. ${preco}   ${item.getDescricao()}`);
    }
  }

  return { texto: linhas.join("\n"), itens };
}

export function formatarResumo(resumo: ResumoValores): string {
  const linhas = [`  Subtotal:          ${formatarReais(resumo.subtotal)}`];

  if (resumo.desconto > 0) {
    linhas.push(`  Promoção:         -${formatarReais(resumo.desconto)}  (${resumo.promocaoAplicada})`);
  }

  linhas.push(
    `  Taxa de entrega:   ${resumo.taxaEntrega === 0 ? "grátis" : formatarReais(resumo.taxaEntrega)}`
  );

  if (resumo.ajustePagamento !== 0) {
    const sinal = resumo.ajustePagamento < 0 ? "-" : "+";
    linhas.push(`  Pagamento:        ${sinal}${formatarReais(Math.abs(resumo.ajustePagamento))}`);
  }

  linhas.push(`  TOTAL:             ${formatarReais(resumo.total)}`);
  return linhas.join("\n");
}

export function formatarPedido(pedido: Pedido, calculadora: CalculadoraDePreco): string {
  const linhas = [
    `──────── Pedido #${pedido.id} - ${pedido.cliente} ────────`,
    `Status: ${nomeStatus(pedido.getStatus())}`
  ];

  for (const item of pedido.getItens()) {
    linhas.push(`  ${item.descrever().padEnd(40)} ${formatarReais(item.getSubtotal())}`);
  }

  const modalidade = pedido.getModalidade();
  const pagamento = pedido.getPagamento();

  if (modalidade) linhas.push(modalidade.descrever());
  if (pagamento) linhas.push(`Pagamento: ${pagamento.descrever()}`);

  if (modalidade) {
    const resumo = pedido.calcularResumo(calculadora);
    linhas.push(formatarResumo(resumo));

    if (pagamento instanceof PagamentoDinheiro && resumo.total <= pagamento.valorEntregue) {
      linhas.push(`  Troco:             ${formatarReais(pagamento.calcularTroco(resumo.total))}`);
    }

    linhas.push(`Tempo estimado: ~${pedido.estimarTempoMinutos()} min`);
  }

  return linhas.join("\n");
}
