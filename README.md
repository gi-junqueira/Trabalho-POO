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
- [ ] demo no terminal
- [ ] API
- [ ] site - loja
- [ ] site - painel da cozinha

## Como rodar

```
npm install
npm run check
```

(ainda não tem o que rodar, vou atualizando aqui)
