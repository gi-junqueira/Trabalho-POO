// Painel do restaurante: os pedidos em colunas por status.
// O botão de cada pedido mostra a PRÓXIMA etapa, que vem do domínio (pedido.proximoStatus),
// e "Cancelar" só aparece quando o domínio diz que pode (pedido.podeCancelar).

import { api, avisar, hora, reais, texto } from "./api.js";
import { acaoParaStatus } from "./apresentacao.js";

const $ = seletor => document.querySelector(seletor);

const COLUNAS = [
  { titulo: "Novos", status: ["CONFIRMADO"] },
  { titulo: "Em preparo", status: ["EM_PREPARO"] },
  { titulo: "Prontos", status: ["PRONTO"] },
  { titulo: "A caminho", status: ["SAIU_PARA_ENTREGA"] },
  { titulo: "Finalizados", status: ["ENTREGUE", "CANCELADO"] }
];

async function atualizarPedidos() {
  try {
    const pedidos = await api("/pedidos");
    desenharQuadro(pedidos);
  } catch (erro) {
    avisar(erro.message);
  }
}

function desenharQuadro(pedidos) {
  $("#quadro").innerHTML = COLUNAS.map(coluna => {
    let lista = pedidos.filter(p => coluna.status.includes(p.status));
    if (coluna.titulo === "Finalizados") lista = lista.reverse().slice(0, 8);

    return `
      <section class="coluna">
        <h2>${coluna.titulo} <span class="coluna__qtd">${lista.length}</span></h2>
        ${lista.length ? lista.map(ficha).join("") : `<p class="coluna__vazia">Nada por aqui.</p>`}
      </section>`;
  }).join("");
}

function ficha(pedido) {
  const tipo = pedido.modalidade.tipo;
  const classes = ["ficha"];
  if (tipo === "RETIRADA") classes.push("ficha--retirada");
  if (pedido.status === "CANCELADO") classes.push("ficha--cancelado");

  const recebido = pedido.historico.find(h => h.status === "CONFIRMADO");

  return `
    <article class="${classes.join(" ")}">
      <div class="ficha__topo"><span>#${pedido.id} ${texto(pedido.cliente)}</span><span>${recebido ? hora(recebido.data) : ""}</span></div>
      <div class="ficha__tipo">${tipo === "ENTREGA" ? "🛵" : "🏪"} ${texto(pedido.modalidade.descricao)}</div>
      <ul>${pedido.itens.map(i => `<li>${texto(i.descricao)}</li>`).join("")}</ul>
      <div class="ficha__total">${reais(pedido.resumo.total)} · ${texto(pedido.pagamento)}</div>
      ${pedido.troco ? `<div>Levar troco de ${reais(pedido.troco)}</div>` : ""}
      ${pedido.status === "CANCELADO" ? `<div><strong>Cancelado</strong></div>` : ""}
      ${pedido.finalizado ? "" : `
        <div class="ficha__acoes">
          <button data-avancar="${pedido.id}">${acaoParaStatus(pedido.proximoStatus, tipo)}</button>
          <button class="cancelar" data-cancelar="${pedido.id}" ${pedido.podeCancelar ? "" : "hidden"}>Cancelar</button>
        </div>`}
    </article>`;
}

// ---------- Cardápio do dia ----------

async function desenharEstoque(itens) {
  itens ??= await api("/cardapio");

  $("#lista-estoque").innerHTML = itens.map(item => {
    const combo = item.categoria === "COMBO";
    return `
      <div class="estoque__item ${combo ? "estoque__item--automatico" : ""}">
        <span>${texto(item.nome)}
          <small>${combo ? `Combo: ${texto(item.itensCombo.join(" + "))}` : reais(item.preco)}</small></span>
        <button data-item="${item.id}" data-disponivel="${item.disponivel}" class="${item.disponivel ? "" : "esgotado"}"
          aria-pressed="${!item.disponivel}">
          ${item.disponivel ? "Disponível" : "Esgotado"}
        </button>
      </div>`;
  }).join("");
}

// ---------- Eventos ----------

$("#quadro").addEventListener("click", async e => {
  const avancar = e.target.closest("[data-avancar]");
  const cancelar = e.target.closest("[data-cancelar]");

  try {
    if (avancar) await api(`/pedidos/${avancar.dataset.avancar}/avancar`, {});
    if (cancelar) await api(`/pedidos/${cancelar.dataset.cancelar}/cancelar`, {});
  } catch (erro) {
    avisar(erro.message);
  }

  atualizarPedidos();
});

$("#lista-estoque").addEventListener("click", async e => {
  const botao = e.target.closest("[data-item]");
  if (!botao) return;

  const itens = await api(`/cardapio/${botao.dataset.item}/disponibilidade`, {
    disponivel: botao.dataset.disponivel !== "true"
  });
  desenharEstoque(itens);
});

document.querySelectorAll("[data-secao]").forEach(botao => botao.addEventListener("click", () => {
  document.querySelectorAll("[data-secao]").forEach(b => b.setAttribute("aria-current", String(b === botao)));
  const estoque = botao.dataset.secao === "estoque";
  $("#quadro").hidden = estoque;
  $("#estoque").hidden = !estoque;
  if (estoque) desenharEstoque();
}));

atualizarPedidos();
setInterval(atualizarPedidos, 3000); // novos pedidos aparecem sozinhos
