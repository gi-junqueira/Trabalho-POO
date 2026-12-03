import { StatusPedido } from "../pedido/StatusPedido";
import { Modalidade, TipoModalidade } from "./Modalidade";

export class RetiradaBalcao extends Modalidade {
  getTipo(): TipoModalidade {
    return "RETIRADA";
  }

  calcularTaxa(_valorItens: number): number {
    return 0;
  }

  getTempoAdicional(): number {
    return 0;
  }

  // Sem a etapa SAIU_PARA_ENTREGA: de PRONTO vai direto para ENTREGUE (cliente retirou).
  getFluxo(): StatusPedido[] {
    return [
      StatusPedido.CONFIRMADO,
      StatusPedido.EM_PREPARO,
      StatusPedido.PRONTO,
      StatusPedido.ENTREGUE
    ];
  }

  descrever(): string {
    return "Retirada no balcão";
  }
}
