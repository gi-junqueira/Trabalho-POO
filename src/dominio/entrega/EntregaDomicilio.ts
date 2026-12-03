import { StatusPedido } from "../pedido/StatusPedido";
import { Modalidade, TipoModalidade } from "./Modalidade";

export class EntregaDomicilio extends Modalidade {
  // Regras de negócio da entrega, em um lugar só:
  static readonly RAIO_MAXIMO_KM = 10;
  static readonly KM_INCLUSOS = 3;
  static readonly TAXA_BASE = 500; // R$ 5,00 até 3 km
  static readonly VALOR_POR_KM_EXTRA = 150; // R$ 1,50 por km além de 3 km
  static readonly FRETE_GRATIS_A_PARTIR_DE = 10000; // pedidos de R$ 100,00 ou mais

  constructor(
    public readonly endereco: string,
    public readonly distanciaKm: number
  ) {
    super();

    if (!endereco.trim()) {
      throw new Error("Informe o endereço de entrega.");
    }

    if (!(distanciaKm > 0)) {
      throw new Error("A distância deve ser maior que zero.");
    }

    if (distanciaKm > EntregaDomicilio.RAIO_MAXIMO_KM) {
      throw new Error(
        `Endereço fora da área de entrega (máximo ${EntregaDomicilio.RAIO_MAXIMO_KM} km).`
      );
    }
  }

  getTipo(): TipoModalidade {
    return "ENTREGA";
  }

  calcularTaxa(valorItens: number): number {
    if (valorItens >= EntregaDomicilio.FRETE_GRATIS_A_PARTIR_DE) {
      return 0;
    }

    const kmExtras = Math.max(0, Math.ceil(this.distanciaKm - EntregaDomicilio.KM_INCLUSOS));
    return EntregaDomicilio.TAXA_BASE + kmExtras * EntregaDomicilio.VALOR_POR_KM_EXTRA;
  }

  /** 10 min para sair + 3 min por km. */
  getTempoAdicional(): number {
    return 10 + Math.ceil(this.distanciaKm * 3);
  }

  getFluxo(): StatusPedido[] {
    return [
      StatusPedido.CONFIRMADO,
      StatusPedido.EM_PREPARO,
      StatusPedido.PRONTO,
      StatusPedido.SAIU_PARA_ENTREGA,
      StatusPedido.ENTREGUE
    ];
  }

  descrever(): string {
    return `Entrega em: ${this.endereco} (${this.distanciaKm} km)`;
  }
}
