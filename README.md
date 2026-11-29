# 🍔 Restaurante Sabor & Cia — Sistema de Delivery

> 🚧 **Projeto em desenvolvimento** — disciplina de Programação Orientada a Objetos

Sistema de pedidos para um restaurante que faz delivery, desenvolvido em **TypeScript** com foco em **Programação Orientada a Objetos**: as regras de negócio ficam em classes de um modelo de domínio, e o site só mostra o que o domínio calcula.

## 📋 Sobre o sistema

- O **cliente** vê o cardápio e monta o pedido com pratos, bebidas, combos e adicionais.
- Ele escolhe a **forma de pagamento** e se quer **receber em casa** ou **retirar no balcão**.
- O **restaurante** acompanha cada pedido desde o preparo até a entrega.
- O sistema **calcula automaticamente o valor final**, com taxa de entrega e promoções.

## ⚙️ Principais regras de negócio (planejadas)

| Área | Regras |
|---|---|
| **Cardápio** | Combos com desconto, calculados a partir dos itens que os compõem. Item em falta deixa o combo indisponível. |
| **Adicionais** | Só podem ser colocados em pratos que os aceitam, com limite por item. |
| **Entrega** | Raio máximo de atendimento, taxa por distância e frete grátis acima de um valor mínimo. |
| **Pagamento** | Desconto no Pix, parcelamento no cartão com valor mínimo e troco no pagamento em dinheiro. |
| **Promoções** | Vários tipos de promoção que não se somam: o sistema aplica automaticamente a mais vantajosa. |
| **Pedido** | Ciclo de vida controlado: só altera enquanto é rascunho, o status só avança e o cancelamento só é aceito antes do preparo. |

## 🧱 Conceitos de POO que serão aplicados

- **Classes abstratas e herança**: itens do cardápio, modalidades de entrega e formas de pagamento
- **Polimorfismo**: cada tipo de item, entrega, pagamento e promoção faz seus próprios cálculos
- **Interfaces**: promoções e repositório de dados
- **Encapsulamento**: o pedido protege o próprio estado
- **Composição**: combos formados por outros itens e pedidos formados por itens
- **Padrão Repository**: persistência desacoplada do domínio (JSON)

## 🗂️ Estrutura planejada

```
src/
├── dominio/        regras de negócio (cardápio, pedido, entrega, pagamento, promoção)
├── persistencia/   salvar e carregar pedidos
├── aplicacao/      serviços que ligam o domínio à persistência
└── web/            API que o site usa
public/             o site: loja do cliente e painel da cozinha
```

## 🛣️ Cronograma

- [x] Configuração do projeto
- [ ] Itens do cardápio (pratos e bebidas)
- [ ] Combos e cardápio
- [ ] Itens do pedido e status
- [ ] Modalidades de entrega
- [ ] Formas de pagamento
- [ ] Promoções
- [ ] Cálculo do valor final
- [ ] Ciclo de vida do pedido
- [ ] Persistência
- [ ] Serviço da aplicação
- [ ] Demonstração das regras no terminal
- [ ] API web
- [ ] Site: loja do cliente
- [ ] Site: painel da cozinha e documentação final

## 🛠️ Tecnologias

- [TypeScript](https://www.typescriptlang.org/)
- [Node.js](https://nodejs.org/) + [Express](https://expressjs.com/) (API)
- HTML, CSS e JavaScript (site)

## ▶️ Como executar

```bash
npm install
npm run check   # verifica se o projeto compila
```

*Os comandos para usar o sistema serão adicionados conforme o desenvolvimento avança.*
