# Sistema de Delivery - Projeto POO

Projeto da disciplina de Programação Orientada a Objetos (em andamento).

A ideia é um sistema pra um restaurante que faz delivery. O cliente vê o cardápio, monta o pedido (pratos, bebidas, combos e adicionais), escolhe como vai pagar e se quer receber em casa ou retirar no balcão. O restaurante acompanha os pedidos do preparo até a entrega, e o sistema calcula o valor final sozinho, com taxa de entrega e promoções.

Feito em TypeScript. As regras de negócio ficam nas classes do domínio, não na tela.

## Regras que vão ter

- combo com desconto, e se algum item do combo acabar o combo fica indisponível
- adicional só em prato que aceita (não dá pra colocar bacon no refri), máximo 3 por item
- entrega até 10 km, taxa por distância, frete grátis acima de R$ 100
- Pix com 5% de desconto, cartão em até 3x (só acima de R$ 60), dinheiro com troco
- promoções não acumulam, o sistema aplica a melhor
- pedido só pode ser alterado antes de confirmar e só pode ser cancelado antes de entrar em preparo

## Conceitos de POO usados

classes abstratas, herança, polimorfismo, interfaces, encapsulamento, composição e o padrão repository (igual no RPG).

## Estrutura

```
src/
  dominio/       regras de negócio
  persistencia/  salvar e carregar pedidos (JSON)
  aplicacao/     serviço que liga tudo
  web/           API
public/          site (loja e painel da cozinha)
```

## Progresso

- [x] configuração do projeto
- [x] itens do cardápio (pratos e bebidas)
- [x] combos e cardápio
- [x] itens do pedido e status
- [x] entrega / retirada
- [x] formas de pagamento
- [x] promoções
- [x] cálculo do valor final
- [x] ciclo de vida do pedido
- [x] persistência
- [x] serviço
- [x] demo no terminal
- [x] API
- [x] site - loja
- [x] site - painel da cozinha

## Como rodar

```
npm install
npm run check   # confere tipos
npm run dev     # sobe o servidor em http://localhost:3000 (desenvolvimento)
npm run demo    # roda a demonstração no terminal
```

Para rodar como em produção (versão compilada):

```
npm run build   # gera a pasta dist/
npm start       # node dist/servidor.js
```

Variáveis de ambiente:

- `PORT` — porta do servidor (padrão 3000; o Render injeta automaticamente)
- `CAMINHO_PEDIDOS` — caminho do arquivo de pedidos (padrão `dados/pedidos.json`)

## Deploy (Render)

O projeto já está pronto para subir no [Render](https://render.com), no plano grátis:

1. Crie uma conta e clique em **New → Web Service**.
2. Conecte este repositório do GitHub.
3. O Render detecta o `render.yaml` e preenche tudo sozinho. Se preferir configurar na mão:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
4. Clique em **Create Web Service** e aguarde o build.

Observação sobre os dados: no plano grátis o disco é **efêmero** — os pedidos
são salvos em JSON mas somem a cada restart/deploy. Para persistência de
verdade, use um Persistent Disk (plano pago) montado em `/data` e defina
`CAMINHO_PEDIDOS=/data/pedidos.json`. Como a persistência fica isolada atrás da
interface `PedidoRepository`, também é possível trocar por um banco de dados no
futuro sem alterar o domínio nem o serviço.
