import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { Cardapio } from "../dominio/cardapio/Cardapio";
import { EntregaDomicilio } from "../dominio/entrega/EntregaDomicilio";
import { Modalidade } from "../dominio/entrega/Modalidade";
import { RetiradaBalcao } from "../dominio/entrega/RetiradaBalcao";
import { CartaoCredito } from "../dominio/pagamento/CartaoCredito";
import { FormaPagamento, TipoPagamento } from "../dominio/pagamento/FormaPagamento";
import { PagamentoDinheiro } from "../dominio/pagamento/PagamentoDinheiro";
import { Pix } from "../dominio/pagamento/Pix";
import { ResumoValores } from "../dominio/pedido/CalculadoraDePreco";
import { ItemPedido } from "../dominio/pedido/ItemPedido";
import { Pedido, RegistroStatus } from "../dominio/pedido/Pedido";
import { StatusPedido } from "../dominio/pedido/StatusPedido";
import { PedidoRepository } from "./PedidoRepository";

// Formato do pedido dentro do arquivo JSON (só dados, sem métodos).
interface PedidoData {
  id: number;
  cliente: string;
  status: StatusPedido;
  historico: RegistroStatus[];
  itens: Array<{ itemId: string; quantidade: number; adicionais: string[] }>;
  modalidade:
    | { tipo: "ENTREGA"; endereco: string; distanciaKm: number }
    | { tipo: "RETIRADA" }
    | null;
  pagamento: { tipo: TipoPagamento; parcelas?: number; valorEntregue?: number } | null;
  resumo: ResumoValores | null;
}

export class JsonPedidoRepository implements PedidoRepository {
  constructor(
    private readonly arquivo: string,
    private readonly cardapio: Cardapio // necessário para reconstruir os itens a partir dos códigos
  ) {}

  async salvar(pedido: Pedido): Promise<void> {
    const dados = this.carregarDados().filter(p => p.id !== pedido.id);
    dados.push(this.paraDados(pedido));
    dados.sort((a, b) => a.id - b.id);

    mkdirSync(dirname(this.arquivo), { recursive: true });
    writeFileSync(this.arquivo, JSON.stringify(dados, null, 2), "utf-8");
  }

  async buscar(id: number): Promise<Pedido> {
    const dados = this.carregarDados().find(p => p.id === id);

    if (!dados) {
      throw new Error(`Pedido #${id} não encontrado.`);
    }

    return this.paraPedido(dados);
  }

  async listar(): Promise<Pedido[]> {
    return this.carregarDados().map(dados => this.paraPedido(dados));
  }

  async proximoId(): Promise<number> {
    return Math.max(0, ...this.carregarDados().map(p => p.id)) + 1;
  }

  // ---------- Objeto -> dados ----------

  private paraDados(pedido: Pedido): PedidoData {
    return {
      id: pedido.id,
      cliente: pedido.cliente,
      status: pedido.getStatus(),
      historico: [...pedido.getHistorico()],
      itens: pedido.getItens().map(i => ({
        itemId: i.item.id,
        quantidade: i.quantidade,
        adicionais: i.getAdicionais().map(a => a.id)
      })),
      modalidade: this.modalidadeParaDados(pedido.getModalidade()),
      pagamento: this.pagamentoParaDados(pedido.getPagamento()),
      resumo: pedido.getResumoConfirmado()
    };
  }

  private modalidadeParaDados(modalidade: Modalidade | null): PedidoData["modalidade"] {
    if (modalidade instanceof EntregaDomicilio) {
      return { tipo: "ENTREGA", endereco: modalidade.endereco, distanciaKm: modalidade.distanciaKm };
    }

    return modalidade ? { tipo: "RETIRADA" } : null;
  }

  private pagamentoParaDados(pagamento: FormaPagamento | null): PedidoData["pagamento"] {
    if (pagamento instanceof CartaoCredito) {
      return { tipo: "CARTAO", parcelas: pagamento.parcelas };
    }

    if (pagamento instanceof PagamentoDinheiro) {
      return { tipo: "DINHEIRO", valorEntregue: pagamento.valorEntregue };
    }

    return pagamento ? { tipo: pagamento.getTipo() } : null;
  }

  // ---------- Dados -> objeto ----------

  private paraPedido(dados: PedidoData): Pedido {
    // Restaura um item SALVO (não é "adicionar item novo"): o ItemPedido ainda
    // valida quantidade e adicionais, mas a disponibilidade atual do cardápio
    // não importa, porque o item pode ter esgotado depois que o pedido foi feito.
    const itens = dados.itens.map(
      itemData =>
        new ItemPedido(
          this.cardapio.buscarItem(itemData.itemId),
          itemData.quantidade,
          itemData.adicionais.map(id => this.cardapio.buscarAdicional(id))
        )
    );

    const modalidade = !dados.modalidade
      ? null
      : dados.modalidade.tipo === "ENTREGA"
        ? new EntregaDomicilio(dados.modalidade.endereco, dados.modalidade.distanciaKm)
        : new RetiradaBalcao();

    return Pedido.restaurar({
      id: dados.id,
      cliente: dados.cliente,
      itens,
      modalidade,
      pagamento: dados.pagamento ? this.criarPagamento(dados.pagamento) : null,
      status: dados.status,
      historico: dados.historico,
      resumo: dados.resumo,
    });
  }

  private criarPagamento(dados: NonNullable<PedidoData["pagamento"]>): FormaPagamento {
    switch (dados.tipo) {
      case "PIX":
        return new Pix();
      case "CARTAO":
        return new CartaoCredito(dados.parcelas ?? 1);
      case "DINHEIRO":
        return new PagamentoDinheiro(dados.valorEntregue ?? 0);
    }
  }

  private carregarDados(): PedidoData[] {
    if (!existsSync(this.arquivo)) {
      return [];
    }

    return JSON.parse(readFileSync(this.arquivo, "utf-8"));
  }
}
