import express, { NextFunction, Request, Response } from "express";
import { join } from "node:path";
import { ServicoPedidos } from "./aplicacao/ServicoPedidos";
import { criarCardapioPadrao } from "./dados/cardapioPadrao";
import { criarPromocoesAtivas } from "./dados/promocoesAtivas";
import { CalculadoraDePreco } from "./dominio/pedido/CalculadoraDePreco";
import { JsonPedidoRepository } from "./persistencia/JsonPedidoRepository";
import { criarRotas } from "./web/rotas";

// Ponto de entrada: monta o sistema (igual ao main do terminal) e o publica na web.
const cardapio = criarCardapioPadrao();
const promocoes = criarPromocoesAtivas();
const calculadora = new CalculadoraDePreco(promocoes);
// Caminho do arquivo de pedidos configurável por ambiente.
// Padrão: "dados/pedidos.json" (local). Em produção, aponte CAMINHO_PEDIDOS
// para um disco persistente (ex.: "/data/pedidos.json") para os dados sobreviverem a restarts.
const caminhoPedidos = process.env.CAMINHO_PEDIDOS ?? "dados/pedidos.json";
const repositorio = new JsonPedidoRepository(caminhoPedidos, cardapio);
const servico = new ServicoPedidos(repositorio, calculadora);

const app = express();
app.use(express.json());
app.use(express.static(join(__dirname, "..", "public"))); // o site (HTML, CSS, JS)
app.use("/api", criarRotas(cardapio, servico, promocoes));

// Toda regra de negócio violada no domínio lança um Error.
// Aqui ele vira uma resposta 400 com a mensagem, que o site mostra para o usuário.
app.use((erro: unknown, _req: Request, res: Response, _next: NextFunction) => {
  res.status(400).json({ erro: erro instanceof Error ? erro.message : String(erro) });
});

const PORTA = Number(process.env.PORT ?? 3000);

app.listen(PORTA, () => {
  console.log("🍔 Sabor & Cia no ar!");
  console.log(`   Cliente:      http://localhost:${PORTA}`);
  console.log(`   Restaurante:  http://localhost:${PORTA}/painel.html`);
});
