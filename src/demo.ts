import { ServicoPedidos } from "./aplicacao/ServicoPedidos";
import { criarCardapioPadrao } from "./dados/cardapioPadrao";
import { criarPromocoesAtivas } from "./dados/promocoesAtivas";
import { EntregaDomicilio } from "./dominio/entrega/EntregaDomicilio";
import { RetiradaBalcao } from "./dominio/entrega/RetiradaBalcao";
import { CartaoCredito } from "./dominio/pagamento/CartaoCredito";
import { PagamentoDinheiro } from "./dominio/pagamento/PagamentoDinheiro";
import { Pix } from "./dominio/pagamento/Pix";
import { CalculadoraDePreco } from "./dominio/pedido/CalculadoraDePreco";
import { formatarCardapio, formatarPedido, nomeStatus } from "./interface/formatacao";
import { MemoriaPedidoRepository } from "./persistencia/MemoriaPedidoRepository";

function etapa(titulo: string): void {
  console.log(`\n\n████ ${titulo} ████`);
}

async function tentar(descricao: string, acao: () => unknown): Promise<void> {
  try {
    await acao();
    console.log(`  ✔ ${descricao}`);
  } catch (erro) {
    console.log(`  ✖ ${descricao}\n     → ${(erro as Error).message}`);
  }
}

async function demo(): Promise<void> {
  const cardapio = criarCardapioPadrao();
  const calculadora = new CalculadoraDePreco(criarPromocoesAtivas());
  const servico = new ServicoPedidos(new MemoriaPedidoRepository(), calculadora);

  const xBurger = cardapio.buscarItem("xburger");
  const refri = cardapio.buscarItem("refri");
  const parmegiana = cardapio.buscarItem("parmegiana");
  const bacon = cardapio.buscarAdicional("bacon");
  const queijo = cardapio.buscarAdicional("queijo");

  etapa("1. CARDÁPIO (herança + polimorfismo: cada item calcula seu preço)");
  console.log(formatarCardapio(cardapio).texto);

  etapa("2. PEDIDO DA ANA: entrega + Pix + promoções não acumulam (vence a melhor)");
  const ana = await servico.iniciarPedido("Ana");
  ana.adicionarItem(xBurger, 2, [bacon, queijo]);
  ana.adicionarItem(refri, 3);
  ana.definirModalidade(new EntregaDomicilio("Rua das Flores, 123", 5));
  ana.definirPagamento(new Pix());
  await servico.confirmar(ana);
  console.log(formatarPedido(ana, calculadora));
  console.log("  (Ela tinha direito a 'leve 3 pague 2' = R$ 6,50, mas 10% = R$ 9,13 é melhor.)");

  etapa("3. REGRAS DE NEGÓCIO BARRANDO O QUE NÃO PODE");
  const teste = await servico.iniciarPedido("Teste");
  await tentar("Bacon no refrigerante", () => teste.adicionarItem(refri, 1, [bacon]));
  await tentar("Quantidade zero", () => teste.adicionarItem(xBurger, 0));
  await tentar("Entrega a 15 km", () => new EntregaDomicilio("Longe, 999", 15));
  await tentar("Parcelar em 5x", () => new CartaoCredito(5));
  await tentar("Confirmar pedido vazio", () => teste.confirmar(calculadora));
  await tentar("Alterar o pedido da Ana depois de confirmado", () => ana.adicionarItem(refri));

  teste.adicionarItem(refri, 1);
  teste.definirModalidade(new RetiradaBalcao());
  teste.definirPagamento(new CartaoCredito(2));
  await tentar("Parcelar pedido de R$ 6,50", () => teste.confirmar(calculadora));
  teste.definirPagamento(new PagamentoDinheiro(500));
  await tentar("Pagar R$ 5,00 em dinheiro um pedido de R$ 6,50", () => teste.confirmar(calculadora));

  etapa("4. PEDIDO DO BRUNO: combo + retirada + dinheiro com troco");
  const bruno = await servico.iniciarPedido("Bruno");
  bruno.adicionarItem(cardapio.buscarItem("combo-burger"), 2);
  bruno.definirModalidade(new RetiradaBalcao());
  bruno.definirPagamento(new PagamentoDinheiro(10000));
  await servico.confirmar(bruno);
  console.log(formatarPedido(bruno, calculadora));

  etapa("5. PEDIDO DA CARLA: acima de R$ 100 → frete grátis + cartão 3x");
  const carla = await servico.iniciarPedido("Carla");
  carla.adicionarItem(cardapio.buscarItem("combo-casal"), 1);
  carla.adicionarItem(parmegiana, 1, [queijo]);
  carla.definirModalidade(new EntregaDomicilio("Av. Brasil, 500", 8));
  carla.definirPagamento(new CartaoCredito(3));
  await servico.confirmar(carla);
  console.log(formatarPedido(carla, calculadora));

  etapa("6. RESTAURANTE ACOMPANHA OS PEDIDOS (o fluxo depende da modalidade)");
  console.log(`  Ana (entrega):  ${nomeStatus(ana.getStatus())}`);
  while (!ana.estaFinalizado()) {
    await servico.avancarStatus(ana.id);
    console.log(`              →  ${nomeStatus(ana.getStatus())}`);
  }

  console.log(`\n  Bruno (retira): ${nomeStatus(bruno.getStatus())}`);
  while (!bruno.estaFinalizado()) {
    await servico.avancarStatus(bruno.id);
    console.log(`              →  ${nomeStatus(bruno.getStatus())}`);
  }
  console.log("  (Bruno não passa por 'Saiu para entrega': quem decide o fluxo é a Modalidade.)\n");

  await tentar(`Avançar pedido #${bruno.id}, que já foi entregue`, () => bruno.avancarStatus());

  await servico.avancarStatus(carla.id);
  await tentar(`Cancelar pedido #${carla.id} já em preparo`, () => carla.cancelar());

  etapa("7. ITEM EM FALTA DERRUBA O COMBO");
  parmegiana.marcarIndisponivel();
  console.log(`  Parmegiana disponível? ${parmegiana.estaDisponivel()}`);
  console.log(`  Combo Casal disponível? ${cardapio.buscarItem("combo-casal").estaDisponivel()}`);
  const dani = await servico.iniciarPedido("Dani");
  await tentar("Pedir Combo Casal", () => dani.adicionarItem(cardapio.buscarItem("combo-casal")));

  etapa("8. PAINEL: pedidos em andamento");
  for (const p of await servico.listarEmAndamento()) {
    console.log(`  #${p.id} ${p.cliente.padEnd(8)} ${nomeStatus(p.getStatus())}`);
  }
}

demo();
