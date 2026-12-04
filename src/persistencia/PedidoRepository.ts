import { Pedido } from "../dominio/pedido/Pedido";

// Mesmo padrão do JogoRepository do RPG: o resto do sistema só conhece esta interface.
// Trocar JSON por SQLite ou Prisma = criar outra classe que implementa esta interface.
export interface PedidoRepository {
  /** Insere ou atualiza o pedido. */
  salvar(pedido: Pedido): Promise<void>;
  buscar(id: number): Promise<Pedido>;
  listar(): Promise<Pedido[]>;
  proximoId(): Promise<number>;
}
