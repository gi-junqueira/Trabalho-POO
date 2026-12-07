import { Pedido } from "../dominio/pedido/Pedido";

// mesma ideia do JogoRepository do RPG. para trocar de banco é só implementar essa interface
export interface PedidoRepository {
  // insere ou atualiza
  salvar(pedido: Pedido): Promise<void>;
  buscar(id: number): Promise<Pedido>;
  listar(): Promise<Pedido[]>;
  proximoId(): Promise<number>;
}
