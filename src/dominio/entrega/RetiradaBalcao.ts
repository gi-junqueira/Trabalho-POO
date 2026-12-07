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

  // não tem SAIU_PARA_ENTREGA, vai de PRONTO direto para ENTREGUE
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
