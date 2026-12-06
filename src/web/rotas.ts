import { Router } from "express";
import { ServicoPedidos } from "../aplicacao/ServicoPedidos";
import { Cardapio } from "../dominio/cardapio/Cardapio";
import { CartaoCredito } from "../dominio/pagamento/CartaoCredito";
import { EntregaDomicilio } from "../dominio/entrega/EntregaDomicilio";
import { Pix } from "../dominio/pagamento/Pix";
import { Promocao } from "../dominio/promocao/Promocao";
import {
  adicionarItens,
  criarModalidade,
  criarPagamento,
  itemParaJson,
  PedidoEntrada,
  pedidoParaJson
} from "./conversores";

// API REST que o site usa. Cada rota é curta: recebe, chama o domínio/serviço, responde.
export function criarRotas(
  cardapio: Cardapio,
  servico: ServicoPedidos,
  promocoes: Promocao[]
): Router {
  const rotas = Router();
  const calculadora = servico.getCalculadora();

  // ---------- Informações do restaurante (as regras vêm das constantes do domínio) ----------

  rotas.get("/info", (_req, res) => {
    res.json({
      raioMaximoKm: EntregaDomicilio.RAIO_MAXIMO_KM,
      taxaBase: EntregaDomicilio.TAXA_BASE,
      freteGratisAPartirDe: EntregaDomicilio.FRETE_GRATIS_A_PARTIR_DE,
      descontoPix: Pix.PERCENTUAL_DESCONTO,
      maximoParcelas: CartaoCredito.MAXIMO_PARCELAS,
      valorMinimoParcelar: CartaoCredito.VALOR_MINIMO_PARCELAR,
      promocoes: promocoes.map(p => p.descricao)
    });
  });

  // ---------- Cardápio ----------

  rotas.get("/cardapio", (_req, res) => {
    res.json(cardapio.listarItens().map(itemParaJson));
  });

  /** Restaurante marca um item como esgotado ou disponível. */
  rotas.post("/cardapio/:id/disponibilidade", (req, res) => {
    const item = cardapio.buscarItem(req.params.id);
    if (req.body.disponivel) item.marcarDisponivel();
    else item.marcarIndisponivel();
    res.json(cardapio.listarItens().map(itemParaJson));
  });

  // ---------- Cliente ----------

  /**
   * Calcula o pedido SEM salvar: o carrinho chama esta rota a cada mudança
   * para mostrar subtotal, promoção, taxa e total — calculados pelo domínio.
   * Problemas na entrega ou no pagamento voltam como avisos (o cliente ainda está preenchendo).
   */
  rotas.post("/pedidos/simular", async (req, res) => {
    const entrada = req.body as PedidoEntrada;
    const pedido = await servico.iniciarPedido(entrada.cliente?.trim() || "Cliente");
    const avisos: string[] = [];

    adicionarItens(pedido, cardapio, entrada.itens);

    if (entrada.modalidade) {
      try {
        pedido.definirModalidade(criarModalidade(entrada.modalidade));
      } catch (erro) {
        avisos.push((erro as Error).message);
      }
    }

    if (entrada.pagamento) {
      try {
        pedido.definirPagamento(criarPagamento(entrada.pagamento));
        if (pedido.getModalidade()) {
          pedido.getPagamento()!.validar(pedido.calcularResumo(calculadora).total);
        }
      } catch (erro) {
        avisos.push((erro as Error).message);
      }
    }

    res.json({ ...pedidoParaJson(pedido, calculadora), avisos });
  });

  /** Confirma o pedido. Aqui qualquer regra violada impede a confirmação. */
  rotas.post("/pedidos", async (req, res) => {
    const entrada = req.body as PedidoEntrada;
    const pedido = await servico.iniciarPedido(entrada.cliente ?? "");

    adicionarItens(pedido, cardapio, entrada.itens);
    if (entrada.modalidade) pedido.definirModalidade(criarModalidade(entrada.modalidade));
    if (entrada.pagamento) pedido.definirPagamento(criarPagamento(entrada.pagamento));

    await servico.confirmar(pedido);
    res.status(201).json(pedidoParaJson(pedido, calculadora));
  });

  rotas.get("/pedidos/:id", async (req, res) => {
    const pedido = await servico.buscar(Number(req.params.id));
    res.json(pedidoParaJson(pedido, calculadora));
  });

  // ---------- Restaurante ----------

  rotas.get("/pedidos", async (_req, res) => {
    const pedidos = await servico.listarTodos();
    res.json(pedidos.map(p => pedidoParaJson(p, calculadora)));
  });

  rotas.post("/pedidos/:id/avancar", async (req, res) => {
    const pedido = await servico.avancarStatus(Number(req.params.id));
    res.json(pedidoParaJson(pedido, calculadora));
  });

  rotas.post("/pedidos/:id/cancelar", async (req, res) => {
    const pedido = await servico.cancelar(Number(req.params.id));
    res.json(pedidoParaJson(pedido, calculadora));
  });

  return rotas;
}
