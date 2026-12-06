// Dados só de APRESENTAÇÃO (ícone e texto de vitrine). Preço, disponibilidade
// e regras vêm sempre do servidor.

export const VITRINE = {
  xburger: { icone: "🍔", texto: "Pão brioche, blend de 160 g, queijo prato, alface e tomate." },
  parmegiana: { icone: "🍝", texto: "Filé empanado com molho de tomate e muçarela gratinada. Acompanha arroz." },
  salada: { icone: "🥗", texto: "Alface romana, croutons, parmesão e molho caesar da casa." },
  refri: { icone: "🥤", texto: "Lata gelada. Escolha o sabor na entrega." },
  suco: { icone: "🍊", texto: "Laranja espremida na hora, sem açúcar." },
  agua: { icone: "💧", texto: "Com ou sem gás." },
  "combo-burger": { icone: "🍔", texto: "" },
  "combo-casal": { icone: "🍽️", texto: "" }
};

export const CATEGORIAS = [
  { id: "PRATO", nome: "Pratos" },
  { id: "BEBIDA", nome: "Bebidas" },
  { id: "COMBO", nome: "Combos" }
];

/** Nome de cada status do ponto de vista do cliente. */
export function nomeStatus(status, tipoModalidade) {
  const nomes = {
    RASCUNHO: "Montando o pedido",
    CONFIRMADO: "Pedido recebido",
    EM_PREPARO: "Em preparo",
    PRONTO: tipoModalidade === "RETIRADA" ? "Pronto para retirar" : "Pronto",
    SAIU_PARA_ENTREGA: "Saiu para entrega",
    ENTREGUE: tipoModalidade === "RETIRADA" ? "Retirado" : "Entregue",
    CANCELADO: "Cancelado"
  };
  return nomes[status] ?? status;
}

/** Texto do botão que leva o pedido para o próximo status (painel do restaurante). */
export function acaoParaStatus(proximo, tipoModalidade) {
  const acoes = {
    EM_PREPARO: "Iniciar preparo",
    PRONTO: "Marcar como pronto",
    SAIU_PARA_ENTREGA: "Enviar entregador",
    ENTREGUE: tipoModalidade === "RETIRADA" ? "Cliente retirou" : "Confirmar entrega"
  };
  return acoes[proximo] ?? "Avançar";
}

/** Bairros atendidos e distância até o restaurante. Distrito Rural fica fora do raio de propósito. */
export const BAIRROS = [
  { nome: "Centro", km: 1.2 },
  { nome: "Jardim das Flores", km: 2.8 },
  { nome: "Vila Nova", km: 4.6 },
  { nome: "Parque Industrial", km: 7.3 },
  { nome: "Alto da Serra", km: 9.5 },
  { nome: "Distrito Rural", km: 14 }
];
