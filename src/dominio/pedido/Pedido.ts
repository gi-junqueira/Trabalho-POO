import { Adicional } from "../cardapio/Adicional";
import { ItemCardapio } from "../cardapio/ItemCardapio";
import { Modalidade } from "../entrega/Modalidade";
import { FormaPagamento } from "../pagamento/FormaPagamento";
import { CalculadoraDePreco, ResumoValores } from "./CalculadoraDePreco";
import { ItemPedido } from "./ItemPedido";
import { StatusPedido } from "./StatusPedido";

export interface RegistroStatus {
  status: StatusPedido;
  data: string; // ISO
}

// A classe central do sistema. Ela garante o CICLO DE VIDA do pedido:
//   - só dá para mexer nos itens enquanto é RASCUNHO
//   - só confirma com itens, modalidade e pagamento válidos
//   - o status só anda para frente, seguindo o fluxo da modalidade
//   - só cancela antes de entrar em preparo
// Nada de fora consegue colocar o pedido em um estado inválido (ENCAPSULAMENTO).
export class Pedido {
  private readonly itens: ItemPedido[] = [];
  private status = StatusPedido.RASCUNHO;
  private historico: RegistroStatus[] = [{ status: StatusPedido.RASCUNHO, data: new Date().toISOString() }];
  private modalidade: Modalidade | null = null;
  private pagamento: FormaPagamento | null = null;
  private resumoConfirmado: ResumoValores | null = null; // valores "congelados" na confirmação

  constructor(
    public readonly id: number,
    public readonly cliente: string
  ) {
    if (!cliente.trim()) {
      throw new Error("Informe o nome do cliente.");
    }
  }

  // ---------- Montagem (só em RASCUNHO) ----------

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

  // ---------- Valores ----------

  /** Depois de confirmado, devolve sempre os valores da confirmação (promoções podem mudar depois). */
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

  // ---------- Ciclo de vida ----------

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
    this.pagamento.validar(resumo.total); // ex.: dinheiro insuficiente lança erro aqui

    this.resumoConfirmado = resumo;
    this.mudarStatus(StatusPedido.CONFIRMADO);
  }

  /** Próxima etapa do pedido, ou null se não houver. Quem define o caminho é a modalidade. */
  getProximoStatus(): StatusPedido | null {
    if (this.status === StatusPedido.RASCUNHO || this.estaFinalizado() || !this.modalidade) {
      return null;
    }

    const fluxo = this.modalidade.getFluxo();
    return fluxo[fluxo.indexOf(this.status) + 1] ?? null;
  }

  /** Restaurante avança para a próxima etapa. */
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

  /** Regra: só cancela antes de entrar em preparo. */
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

  // ---------- Getters (somente leitura) ----------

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

  // ---------- Reconstrução de um pedido salvo (usado pelo repositório) ----------
  //
  // Em vez de um método de instância público (como o antigo restaurarEstado), que
  // deixaria qualquer código pular um pedido já existente direto para ENTREGUE,
  // a restauração é uma FÁBRICA ESTÁTICA: ela só cria um objeto NOVO. Um pedido
  // que já está em memória continua mudando de estado apenas pelas regras
  // (confirmar, avancarStatus, cancelar).
  //
  // Por estar dentro da classe, a fábrica pode mexer nos campos privados, então:
  //  - os itens salvos entram SEM a checagem de disponibilidade (essa regra vale
  //    só para montar um pedido novo; um item esgotado hoje não invalida um
  //    pedido feito ontem);
  //  - o estado salvo passa por uma checagem de coerência antes de ser aceito.
  //
  // Meio-termo consciente: o TypeScript não tem "friend"/visibilidade de pacote,
  // então a fábrica continua acessível a qualquer código. O ganho é que ela não
  // altera pedidos existentes e recusa estados incoerentes.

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

  // ---------- Privados ----------

  private garantirRascunho(): void {
    if (this.status !== StatusPedido.RASCUNHO) {
      throw new Error(`Pedido #${this.id} já foi confirmado e não pode ser alterado.`);
    }
  }

  /** Recusa um estado salvo que as regras do pedido nunca teriam produzido. */
  private validarEstadoRestaurado(): void {
    const ultimo = this.historico[this.historico.length - 1];

    if (!ultimo || this.historico[0].status !== StatusPedido.RASCUNHO || ultimo.status !== this.status) {
      throw new Error(`Pedido #${this.id}: histórico salvo não confere com o status ${this.status}.`);
    }

    if (this.status === StatusPedido.RASCUNHO) {
      return;
    }

    if (this.status === StatusPedido.CANCELADO) {
      // Só cancela antes do preparo: o status anterior tem que ser RASCUNHO ou CONFIRMADO.
      const anterior = this.historico[this.historico.length - 2]?.status;
      if (anterior !== StatusPedido.RASCUNHO && anterior !== StatusPedido.CONFIRMADO) {
        throw new Error(`Pedido #${this.id}: cancelamento salvo depois do preparo.`);
      }
      return;
    }

    // Daqui para frente o pedido foi confirmado: precisa ter o que confirmar() exige.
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
