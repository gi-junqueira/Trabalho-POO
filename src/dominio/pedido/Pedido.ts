import { Adicional } from "../cardapio/Adicional";
import { ItemCardapio } from "../cardapio/ItemCardapio";
import { Modalidade } from "../entrega/Modalidade";
import { FormaPagamento } from "../pagamento/FormaPagamento";
import { CalculadoraDePreco, ResumoValores } from "./CalculadoraDePreco";
import { ItemPedido } from "./ItemPedido";
import { StatusPedido } from "./StatusPedido";

export interface RegistroStatus {
  status: StatusPedido;
  data: string; // data em ISO
}

// classe principal. controla o ciclo de vida do pedido, então ninguém de fora
// consegue deixar ele num estado inválido
export class Pedido {
  private readonly itens: ItemPedido[] = [];
  private status = StatusPedido.RASCUNHO;
  private historico: RegistroStatus[] = [{ status: StatusPedido.RASCUNHO, data: new Date().toISOString() }];
  private modalidade: Modalidade | null = null;
  private pagamento: FormaPagamento | null = null;
  private resumoConfirmado: ResumoValores | null = null; // valores salvos no momento da confirmação

  constructor(
    public readonly id: number,
    public readonly cliente: string
  ) {
    if (!cliente.trim()) {
      throw new Error("Informe o nome do cliente.");
    }
  }

  // Montagem (só em RASCUNHO)

  adicionarItem(item: ItemCardapio, quantidade = 1, adicionais: Adicional[] = []): void {
    this.garantirRascunho();

    if (!item.estaDisponivel()) {
      throw new Error(`"${item.nome}" está indisponível no momento.`);
    }

    this.itens.push(new ItemPedido(item, quantidade, adicionais));
  }

  removerItem(indice: number): void {
    this.garantirRascunho();

    if (indice < 0 || indice >= this.itens.length) {
      throw new Error("Item não encontrado no pedido.");
    }

    this.itens.splice(indice, 1);
  }

  definirModalidade(modalidade: Modalidade): void {
    this.garantirRascunho();
    this.modalidade = modalidade;
  }

  definirPagamento(pagamento: FormaPagamento): void {
    this.garantirRascunho();
    this.pagamento = pagamento;
  }

  // Valores

  // depois de confirmado usa os valores salvos, já que a promoção pode mudar
  calcularResumo(calculadora: CalculadoraDePreco): ResumoValores {
    if (this.resumoConfirmado) {
      return this.resumoConfirmado;
    }

    if (!this.modalidade) {
      throw new Error("Escolha entrega ou retirada para calcular o valor.");
    }

    return calculadora.calcular(this.itens, this.modalidade, this.pagamento ?? undefined);
  }

  estimarTempoMinutos(): number {
    const preparo = Math.max(0, ...this.itens.map(i => i.item.getTempoPreparo()));
    return preparo + (this.modalidade?.getTempoAdicional() ?? 0);
  }

  // Ciclo de vida

  confirmar(calculadora: CalculadoraDePreco): void {
    this.garantirRascunho();

    if (this.itens.length === 0) {
      throw new Error("O pedido está vazio.");
    }

    if (!this.modalidade) {
      throw new Error("Escolha entrega ou retirada.");
    }

    if (!this.pagamento) {
      throw new Error("Escolha a forma de pagamento.");
    }

    const resumo = calculadora.calcular(this.itens, this.modalidade, this.pagamento);
    this.pagamento.validar(resumo.total); // lança erro se o dinheiro não der

    this.resumoConfirmado = resumo;
    this.mudarStatus(StatusPedido.CONFIRMADO);
  }

  // próximo status segundo a modalidade, ou null se acabou
  getProximoStatus(): StatusPedido | null {
    if (this.status === StatusPedido.RASCUNHO || this.estaFinalizado() || !this.modalidade) {
      return null;
    }

    const fluxo = this.modalidade.getFluxo();
    return fluxo[fluxo.indexOf(this.status) + 1] ?? null;
  }

  // restaurante passa o pedido para próxima etapa
  avancarStatus(): StatusPedido {
    if (this.status === StatusPedido.RASCUNHO) {
      throw new Error("O pedido ainda não foi confirmado pelo cliente.");
    }

    const proximo = this.getProximoStatus();

    if (!proximo) {
      throw new Error(`Pedido #${this.id} já está finalizado (${this.status}).`);
    }

    this.mudarStatus(proximo);
    return proximo;
  }

  // só dá para cancelar antes de ir pro preparo
  podeCancelar(): boolean {
    return this.status === StatusPedido.RASCUNHO || this.status === StatusPedido.CONFIRMADO;
  }

  cancelar(): void {
    if (!this.podeCancelar()) {
      throw new Error(
        `Pedido #${this.id} não pode mais ser cancelado: já está ${this.status}.`
      );
    }

    this.mudarStatus(StatusPedido.CANCELADO);
  }

  estaFinalizado(): boolean {
    return this.status === StatusPedido.ENTREGUE || this.status === StatusPedido.CANCELADO;
  }

  // Getters

  getStatus(): StatusPedido {
    return this.status;
  }

  getItens(): readonly ItemPedido[] {
    return this.itens;
  }

  getModalidade(): Modalidade | null {
    return this.modalidade;
  }

  getPagamento(): FormaPagamento | null {
    return this.pagamento;
  }

  getHistorico(): readonly RegistroStatus[] {
    return this.historico;
  }

  // Restauração (usado pelo repositório)

  // fábrica estática para não deixar alterar pedido já existente. ignora se o item
  // esgotou depois, mas confere se o estado salvo faz sentido

  static restaurar(dados: {
    id: number;
    cliente: string;
    itens: ItemPedido[];
    modalidade: Modalidade | null;
    pagamento: FormaPagamento | null;
    status: StatusPedido;
    historico: RegistroStatus[];
    resumo: ResumoValores | null;
  }): Pedido {
    const pedido = new Pedido(dados.id, dados.cliente);

    pedido.itens.push(...dados.itens);
    pedido.modalidade = dados.modalidade;
    pedido.pagamento = dados.pagamento;
    pedido.status = dados.status;
    pedido.historico = [...dados.historico];
    pedido.resumoConfirmado = dados.resumo;

    pedido.validarEstadoRestaurado();
    return pedido;
  }

  getResumoConfirmado(): ResumoValores | null {
    return this.resumoConfirmado;
  }

  // Privados

  private garantirRascunho(): void {
    if (this.status !== StatusPedido.RASCUNHO) {
      throw new Error(`Pedido #${this.id} já foi confirmado e não pode ser alterado.`);
    }
  }

  // barra estados que as regras nunca deixariam acontecer
  private validarEstadoRestaurado(): void {
    const ultimo = this.historico[this.historico.length - 1];

    if (!ultimo || this.historico[0].status !== StatusPedido.RASCUNHO || ultimo.status !== this.status) {
      throw new Error(`Pedido #${this.id}: histórico salvo não confere com o status ${this.status}.`);
    }

    if (this.status === StatusPedido.RASCUNHO) {
      return;
    }

    if (this.status === StatusPedido.CANCELADO) {
      // cancelado só pode ter vindo de RASCUNHO ou CONFIRMADO
      const anterior = this.historico[this.historico.length - 2]?.status;
      if (anterior !== StatusPedido.RASCUNHO && anterior !== StatusPedido.CONFIRMADO) {
        throw new Error(`Pedido #${this.id}: cancelamento salvo depois do preparo.`);
      }
      return;
    }

    // daqui para frente já foi confirmado, então tem que ter o que confirmar() pede
    if (this.itens.length === 0 || !this.modalidade || !this.pagamento || !this.resumoConfirmado) {
      throw new Error(`Pedido #${this.id}: pedido ${this.status} salvo sem itens, modalidade, pagamento ou valores.`);
    }

    if (!this.modalidade.getFluxo().includes(this.status)) {
      throw new Error(`Pedido #${this.id}: status ${this.status} não existe para ${this.modalidade.descrever()}.`);
    }
  }

  private mudarStatus(novo: StatusPedido): void {
    this.status = novo;
    this.historico.push({ status: novo, data: new Date().toISOString() });
  }
}
