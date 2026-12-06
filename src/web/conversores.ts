import { Cardapio } from "../dominio/cardapio/Cardapio";
import { Combo } from "../dominio/cardapio/Combo";
import { ItemCardapio } from "../dominio/cardapio/ItemCardapio";
import { Prato } from "../dominio/cardapio/Prato";
import { EntregaDomicilio } from "../dominio/entrega/EntregaDomicilio";
import { Modalidade } from "../dominio/entrega/Modalidade";
import { RetiradaBalcao } from "../dominio/entrega/RetiradaBalcao";
import { CartaoCredito } from "../dominio/pagamento/CartaoCredito";
import { FormaPagamento } from "../dominio/pagamento/FormaPagamento";
import { PagamentoDinheiro } from "../dominio/pagamento/PagamentoDinheiro";
import { Pix } from "../dominio/pagamento/Pix";
import { CalculadoraDePreco } from "../dominio/pedido/CalculadoraDePreco";
import { Pedido } from "../dominio/pedido/Pedido";

// O site conversa com o servidor em JSON. Este arquivo traduz:
//   JSON que chega do navegador  →  objetos do domínio (com todas as validações)
//   objetos do domínio           →  JSON que vai para o navegador
// Repare: aqui não há regra de negócio. Preço, taxa, desconto, status...
// tudo é perguntado aos objetos do domínio.

// ---------- O que o navegador envia ----------

export interface ItemEntrada {
  itemId: string;
  quantidade: number;
  adicionais: string[];
}

export type ModalidadeEntrada =
  | { tipo: "ENTREGA"; endereco: string; distanciaKm: number }
  | { tipo: "RETIRADA" };

export type PagamentoEntrada =
  | { tipo: "PIX" }
  | { tipo: "CARTAO"; parcelas: number }
  | { tipo: "DINHEIRO"; valorEntregue: number };

export interface PedidoEntrada {
  cliente: string;
  itens: ItemEntrada[];
  modalidade: ModalidadeEntrada | null;
  pagamento: PagamentoEntrada | null;
}

export function criarModalidade(dados: ModalidadeEntrada): Modalidade {
  return dados.tipo === "ENTREGA"
    ? new EntregaDomicilio(dados.endereco ?? "", Number(dados.distanciaKm))
    : new RetiradaBalcao();
}

export function criarPagamento(dados: PagamentoEntrada): FormaPagamento {
  switch (dados.tipo) {
    case "PIX":
      return new Pix();
    case "CARTAO":
      return new CartaoCredito(Number(dados.parcelas));
    case "DINHEIRO":
      return new PagamentoDinheiro(Number(dados.valorEntregue));
    default:
      throw new Error("Forma de pagamento desconhecida.");
  }
}

/** Adiciona os itens do carrinho ao pedido. Qualquer regra violada vira um erro. */
export function adicionarItens(pedido: Pedido, cardapio: Cardapio, itens: ItemEntrada[]): void {
  for (const entrada of itens ?? []) {
    pedido.adicionarItem(
      cardapio.buscarItem(entrada.itemId),
      Number(entrada.quantidade),
      (entrada.adicionais ?? []).map(id => cardapio.buscarAdicional(id))
    );
  }
}

// ---------- O que o servidor devolve ----------

export function itemParaJson(item: ItemCardapio) {
  return {
    id: item.id,
    nome: item.nome,
    categoria: item.getCategoria(),
    descricao: item.getDescricao(),
    preco: item.getPreco(),
    tempoPreparo: item.getTempoPreparo(),
    disponivel: item.estaDisponivel(),
    adicionais:
      item instanceof Prato
        ? item.getAdicionaisPermitidos().map(a => ({ id: a.id, nome: a.nome, preco: a.preco }))
        : [],
    itensCombo: item instanceof Combo ? item.getItens().map(i => i.nome) : []
  };
}

export function pedidoParaJson(pedido: Pedido, calculadora: CalculadoraDePreco) {
  const modalidade = pedido.getModalidade();
  const pagamento = pedido.getPagamento();
  const resumo = modalidade ? pedido.calcularResumo(calculadora) : null;

  let troco: number | null = null;
  if (resumo && pagamento instanceof PagamentoDinheiro && pagamento.valorEntregue >= resumo.total) {
    troco = pagamento.calcularTroco(resumo.total);
  }

  return {
    id: pedido.id,
    cliente: pedido.cliente,
    status: pedido.getStatus(),
    proximoStatus: pedido.getProximoStatus(),
    podeCancelar: pedido.podeCancelar(),
    finalizado: pedido.estaFinalizado(),
    itens: pedido.getItens().map(i => ({
      descricao: i.descrever(),
      quantidade: i.quantidade,
      subtotal: i.getSubtotal()
    })),
    modalidade: modalidade
      ? { tipo: modalidade.getTipo(), descricao: modalidade.descrever(), fluxo: modalidade.getFluxo() }
      : null,
    pagamento: pagamento ? pagamento.descrever() : null,
    resumo,
    troco,
    tempoEstimado: pedido.estimarTempoMinutos(),
    historico: pedido.getHistorico()
  };
}
