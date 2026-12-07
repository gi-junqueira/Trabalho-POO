import { Pedido } from "../dominio/pedido/Pedido";
import { PedidoRepository } from "./PedidoRepository";

// guarda só em memória, usado na demo
export class MemoriaPedidoRepository implements PedidoRepository {
  private readonly pedidos = new Map<number, Pedido>();

  async salvar(pedido: Pedido): Promise<void> {
    this.pedidos.set(pedido.id, pedido);
  }

  async buscar(id: number): Promise<Pedido> {
    const pedido = this.pedidos.get(id);

    if (!pedido) {
      throw new Error(`Pedido #${id} não encontrado.`);
    }

    return pedido;
  }

  async listar(): Promise<Pedido[]> {
    return [...this.pedidos.values()].sort((a, b) => a.id - b.id);
  }

  async proximoId(): Promise<number> {
    return Math.max(0, ...this.pedidos.keys()) + 1;
  }
}
