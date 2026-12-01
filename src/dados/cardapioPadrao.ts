import { Adicional } from "../dominio/cardapio/Adicional";
import { Bebida } from "../dominio/cardapio/Bebida";
import { Cardapio } from "../dominio/cardapio/Cardapio";
import { Combo } from "../dominio/cardapio/Combo";
import { Prato } from "../dominio/cardapio/Prato";

export function criarCardapioPadrao(): Cardapio {
  const cardapio = new Cardapio();

  const bacon = new Adicional("bacon", "Bacon", 400);
  const queijo = new Adicional("queijo", "Queijo extra", 300);
  const ovo = new Adicional("ovo", "Ovo", 250);
  const batata = new Adicional("batata", "Porção de batata", 900);

  [bacon, queijo, ovo, batata].forEach(a => cardapio.adicionarAdicional(a));

  const xBurger = new Prato("xburger", "X-Burger", 2890, 20, [bacon, queijo, ovo, batata]);
  const parmegiana = new Prato("parmegiana", "Filé à Parmegiana", 4590, 35, [queijo, batata]);
  const salada = new Prato("salada", "Salada Caesar", 2490, 10, [bacon]);

  const refri = new Bebida("refri", "Refrigerante lata", 650, 350);
  const suco = new Bebida("suco", "Suco natural", 990, 500);
  const agua = new Bebida("agua", "Água mineral", 450, 500);

  [xBurger, parmegiana, salada, refri, suco, agua].forEach(i => cardapio.adicionarItem(i));

  cardapio.adicionarItem(new Combo("combo-burger", "Combo Burger", [xBurger, refri], 10));
  cardapio.adicionarItem(new Combo("combo-casal", "Combo Casal", [parmegiana, salada, suco], 15));

  return cardapio;
}
