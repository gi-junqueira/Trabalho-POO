import { CalculadoraDePreco } from "../dominio/pedido/CalculadoraDePreco";
import { Pedido } from "../dominio/pedido/Pedido";
import { StatusPedido } from "../dominio/pedido/StatusPedido";
import { PedidoRepository } from "../persistencia/PedidoRepository";

export class ServicoPedidos {
  constructor(
    private readonly repositorio: PedidoRepository,
    private readonly calculadora: CalculadoraDePreco
  ) {}

  getCalculadora(): CalculadoraDePreco {
    return this.calculadora;
  }

  async iniciarPedido(cliente: string): Promise<Pedido> {
    const id = await this.repositorio.proximoId();
    return new Pedido(id, cliente);
  }

  async confirmar(pedido: Pedido): Promise<void> {
    pedido.confirmar(this.calculadora);
    await this.repositorio.salvar(pedido);
  }

  async avancarStatus(id: number): Promise<Pedido> {
    const pedido = await this.repositorio.buscar(id);
    pedido.avancarStatus();
    await this.repositorio.salvar(pedido);
    return pedido;
  }

  async cancelar(id: number): Promise<Pedido> {
    const pedido = await this.repositorio.buscar(id);
    pedido.cancelar();
    await this.repositorio.salvar(pedido);
    return pedido;
  }

  async buscar(id: number): Promise<Pedido> {
    return this.repositorio.buscar(id);
  }

  async listarEmAndamento(): Promise<Pedido[]> {
    const pedidos = await this.repositorio.listar();
    return pedidos.filter(p => !p.estaFinalizado());
  }

  async listarPorStatus(status: StatusPedido): Promise<Pedido[]> {
    const pedidos = await this.repositorio.listar();
    return pedidos.filter(p => p.getStatus() === status);
  }

  async listarTodos(): Promise<Pedido[]> {
    return this.repositorio.listar();
  }
}
