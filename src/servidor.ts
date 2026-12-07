import express, { NextFunction, Request, Response } from "express";
import { join } from "node:path";
import { ServicoPedidos } from "./aplicacao/ServicoPedidos";
import { criarCardapioPadrao } from "./dados/cardapioPadrao";
import { criarPromocoesAtivas } from "./dados/promocoesAtivas";
import { CalculadoraDePreco } from "./dominio/pedido/CalculadoraDePreco";
import { JsonPedidoRepository } from "./persistencia/JsonPedidoRepository";
import { criarRotas } from "./web/rotas";

// entrada da versão web, monta tudo igual ao main do terminal
const cardapio = criarCardapioPadrao();
const promocoes = criarPromocoesAtivas();
const calculadora = new CalculadoraDePreco(promocoes);
// em produção dá para apontar CAMINHO_PEDIDOS para um disco persistente
const caminhoPedidos = process.env.CAMINHO_PEDIDOS ?? "dados/pedidos.json";
const repositorio = new JsonPedidoRepository(caminhoPedidos, cardapio);
const servico = new ServicoPedidos(repositorio, calculadora);

const app = express();
app.use(express.json());
app.use(express.static(join(__dirname, "..", "public"))); // front-end
app.use("/api", criarRotas(cardapio, servico, promocoes));

// erro de regra de negócio vira 400 com a mensagem pro site mostrar
app.use((erro: unknown, _req: Request, res: Response, _next: NextFunction) => {
  res.status(400).json({ erro: erro instanceof Error ? erro.message : String(erro) });
});

const PORTA = Number(process.env.PORT ?? 3000);

app.listen(PORTA, () => {
  console.log("🍔 Sabor & Cia no ar!");
  console.log(`   Cliente:      http://localhost:${PORTA}`);
  console.log(`   Restaurante:  http://localhost:${PORTA}/painel.html`);
});
