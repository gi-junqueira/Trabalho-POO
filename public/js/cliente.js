// Tela do cliente: cardápio, sacola, checkout e acompanhamento.
// Toda conta (subtotal, promoção, taxa, total, troco, tempo) é feita pelo DOMÍNIO no servidor:
// a cada mudança na sacola, o site chama /api/pedidos/simular e só mostra o resultado.

import { api, avisar, hora, reais, texto } from "./api.js";
import { BAIRROS, CATEGORIAS, VITRINE, nomeStatus } from "./apresentacao.js";

const $ = seletor => document.querySelector(seletor);

let cardapio = [];
let sacola = []; // [{ itemId, quantidade, adicionais: [ids] }]
let itemAberto = null;
let quantidadeJanela = 1;
let numeroSimulacao = 0;
let temporizadorAcompanhamento = null;

// ---------------- Início ----------------

async function iniciar() {
  const [info, itens] = await Promise.all([api("/info"), api("/cardapio")]);
  cardapio = itens;

  $("#info").innerHTML = `
    <li>Entrega em <strong>30–60 min</strong></li>
    <li>Frete grátis acima de <strong>${reais(info.freteGratisAPartirDe)}</strong></li>
    <li><strong>${info.descontoPix}% off</strong> no Pix</li>
    <li id="link-pedido"></li>`;

  $("#promos").innerHTML = info.promocoes.map(p => `<span class="promo">🏷️ ${texto(p)}</span>`).join("");

  $("#bairro").innerHTML = BAIRROS.map(
    b => `<option value="${b.km}">${b.nome} (${b.km.toLocaleString("pt-BR")} km)</option>`
  ).join("");

  $("#parcelas").innerHTML = Array.from({ length: info.maximoParcelas }, (_, i) =>
    `<option value="${i + 1}">${i === 0 ? "À vista" : `${i + 1}x sem juros`}</option>`
  ).join("");

  desenharCardapio();
  ligarEventos();
  mostrarLinkUltimoPedido();
}

function desenharCardapio() {
  $("#abas").innerHTML = CATEGORIAS.map(
    (c, i) => `<button class="aba" data-alvo="${c.id}" aria-current="${i === 0}">${c.nome}</button>`
  ).join("");

  $("#cardapio").innerHTML = CATEGORIAS.map(categoria => {
    const itens = cardapio.filter(i => i.categoria === categoria.id);
    return `
      <section class="categoria" id="cat-${categoria.id}">
        <h2>${categoria.nome}</h2>
        <div class="itens">${itens.map(cartaoItem).join("")}</div>
      </section>`;
  }).join("");
}

function cartaoItem(item) {
  const vitrine = VITRINE[item.id] ?? { icone: "🍴", texto: "" };
  const descricao = item.itensCombo.length ? item.itensCombo.join(" + ") : vitrine.texto;

  return `
    <button class="item" data-item="${item.id}" ${item.disponivel ? "" : "disabled"}>
      <span>
        <span class="item__nome">${texto(item.nome)}</span>
        <p class="item__texto">${texto(descricao)}</p>
        ${item.disponivel
          ? `<span class="item__preco">${reais(item.preco)}</span>`
          : `<span class="item__esgotado">Esgotado hoje</span>`}
      </span>
      <span class="item__foto" aria-hidden="true">${vitrine.icone}</span>
    </button>`;
}

// ---------------- Janela do item ----------------

function abrirItem(id) {
  itemAberto = cardapio.find(i => i.id === id);
  quantidadeJanela = 1;

  const vitrine = VITRINE[itemAberto.id] ?? { icone: "🍴", texto: "" };
  $("#janela-foto").textContent = vitrine.icone;
  $("#janela-nome").textContent = itemAberto.nome;
  $("#janela-texto").textContent = itemAberto.itensCombo.length
    ? `Leva: ${itemAberto.itensCombo.join(", ")}.`
    : vitrine.texto;
  $("#janela-preco").textContent = reais(itemAberto.preco);
  $("#quantidade").textContent = "1";

  $("#janela-adicionais").innerHTML = itemAberto.adicionais.length
    ? `<h3 style="margin:18px 0 4px">Quer turbinar?</h3>` +
      itemAberto.adicionais.map(a => `
        <label class="adicional">
          <input type="checkbox" value="${a.id}">
          <span class="adicional__nome">${texto(a.nome)}</span>
          <span class="adicional__preco">+ ${reais(a.preco)}</span>
        </label>`).join("")
    : "";

  $("#janela-item").showModal();
}

function adicionarDaJanela() {
  const adicionais = [...document.querySelectorAll("#janela-adicionais input:checked")].map(i => i.value);
  const mesmo = sacola.find(
    l => l.itemId === itemAberto.id && [...l.adicionais].sort().join() === [...adicionais].sort().join()
  );

  mudarSacola(() => {
    if (mesmo) mesmo.quantidade += quantidadeJanela;
    else sacola.push({ itemId: itemAberto.id, quantidade: quantidadeJanela, adicionais });
  }, `${itemAberto.nome} na sacola.`);
}

// ---------------- Sacola ----------------

/**
 * Aplica uma mudança na sacola e pede ao domínio para recalcular.
 * Se o domínio recusar (ex.: mais de 3 adicionais, quantidade acima do limite),
 * a mudança é desfeita e a mensagem da regra aparece na tela.
 */
async function mudarSacola(mudanca, mensagemOk) {
  const anterior = structuredClone(sacola);
  mudanca();

  try {
    await simular();
    if (mensagemOk) avisar(mensagemOk, "ok");
  } catch (erro) {
    sacola = anterior;
    avisar(erro.message);
    await simular().catch(() => {});
  }
}

function montarEntrada() {
  const modalidade = document.querySelector("[name=modalidade]:checked").value;
  const pagamento = document.querySelector("[name=pagamento]:checked").value;
  const valorDigitado = Number($("#valor-entregue").value.replace(",", "."));

  return {
    cliente: $("#cliente").value,
    itens: sacola,
    modalidade:
      modalidade === "ENTREGA"
        ? { tipo: "ENTREGA", endereco: $("#endereco").value, distanciaKm: Number($("#bairro").value) }
        : { tipo: "RETIRADA" },
    pagamento:
      pagamento === "PIX" ? { tipo: "PIX" }
      : pagamento === "CARTAO" ? { tipo: "CARTAO", parcelas: Number($("#parcelas").value) }
      : { tipo: "DINHEIRO", valorEntregue: Math.round((valorDigitado || 0) * 100) }
  };
}

async function simular() {
  const vazia = sacola.length === 0;
  $("#sacola-vazia").hidden = !vazia;
  $("#sacola-conteudo").hidden = vazia;
  $("#barra-sacola").hidden = vazia;
  if (vazia) return;

  const numero = ++numeroSimulacao;
  const resultado = await api("/pedidos/simular", montarEntrada());
  if (numero !== numeroSimulacao) return; // chegou uma resposta mais nova

  desenharSacola(resultado);
}

function desenharSacola(pedido) {
  $("#sacola-itens").innerHTML = pedido.itens.map((linha, i) => `
    <div class="linha-item">
      <span>${texto(linha.descricao.replace(/^\d+x /, ""))}</span>
      <span class="linha-item__valor">${reais(linha.subtotal)}</span>
      <span class="contador">
        <button data-menos="${i}" aria-label="Tirar um">−</button>
        <span>${linha.quantidade}</span>
        <button data-mais="${i}" aria-label="Pôr mais um">+</button>
      </span>
    </div>`).join("");

  const r = pedido.resumo;
  $("#resumo").innerHTML = r ? `
    <div class="resumo__linha"><span>Subtotal</span><span>${reais(r.subtotal)}</span></div>
    ${r.desconto ? `<div class="resumo__linha resumo__linha--desconto"><span>${texto(r.promocaoAplicada)}</span><span>− ${reais(r.desconto)}</span></div>` : ""}
    <div class="resumo__linha"><span>Taxa de entrega</span><span>${r.taxaEntrega ? reais(r.taxaEntrega) : "Grátis"}</span></div>
    ${r.ajustePagamento ? `<div class="resumo__linha resumo__linha--desconto"><span>Desconto do Pix</span><span>− ${reais(-r.ajustePagamento)}</span></div>` : ""}
    <div class="resumo__linha resumo__linha--total"><span>Total</span><span>${reais(r.total)}</span></div>
    ${pedido.troco !== null ? `<p class="resumo__nota">Troco: ${reais(pedido.troco)}</p>` : ""}
    <p class="resumo__nota">Chega em cerca de ${pedido.tempoEstimado} min.</p>`
    : `<p class="resumo__nota">Preencha a entrega para ver a taxa e o total.</p>`;

  $("#avisos").innerHTML = pedido.avisos.map(a => `<li>${texto(a)}</li>`).join("");

  const qtd = pedido.itens.reduce((s, l) => s + l.quantidade, 0);
  $("#barra-qtd").textContent = `Ver sacola (${qtd} ${qtd === 1 ? "item" : "itens"})`;
  $("#barra-total").textContent = r ? reais(r.total) : "";
}

async function fazerPedido() {
  const botao = $("#fazer-pedido");
  botao.disabled = true;

  try {
    const pedido = await api("/pedidos", montarEntrada());
    sacola = [];
    await simular();
    guardarUltimoPedido(pedido.id);
    $("#sacola").classList.remove("sacola--aberta");
    mostrarAcompanhamento(pedido.id);
  } catch (erro) {
    avisar(erro.message); // ex.: "Valor em dinheiro insuficiente..."
  } finally {
    botao.disabled = false;
  }
}

// ---------------- Acompanhamento ----------------

function mostrarAcompanhamento(id) {
  $("#tela-loja").hidden = true;
  $("#tela-acompanhamento").hidden = false;
  window.scrollTo(0, 0);

  const atualizar = async () => {
    try {
      desenharAcompanhamento(await api(`/pedidos/${id}`));
    } catch (erro) {
      avisar(erro.message);
    }
  };

  clearInterval(temporizadorAcompanhamento);
  atualizar();
  temporizadorAcompanhamento = setInterval(atualizar, 3000); // o restaurante muda o status no painel
}

function desenharAcompanhamento(pedido) {
  const tipo = pedido.modalidade.tipo;
  const quando = Object.fromEntries(pedido.historico.map(h => [h.status, h.data]));
  const posicaoAtual = pedido.modalidade.fluxo.indexOf(pedido.status);

  const etapas = pedido.modalidade.fluxo.map((status, i) => {
    const classe = pedido.status === "CANCELADO" ? "" : i < posicaoAtual ? "etapa--feita" : i === posicaoAtual ? "etapa--atual" : "";
    return `<li class="etapa ${classe}">${nomeStatus(status, tipo)}
      ${quando[status] ? `<span class="etapa__hora">${hora(quando[status])}</span>` : ""}</li>`;
  }).join("");

  const r = pedido.resumo;
  $("#tela-acompanhamento").innerHTML = `
    <h2>${pedido.finalizado && pedido.status !== "CANCELADO" ? "Bom apetite! 😋" : `Pedido #${pedido.id}`}</h2>
    <p class="acompanhamento__tempo">
      ${pedido.finalizado ? nomeStatus(pedido.status, tipo) : `Previsão: cerca de ${pedido.tempoEstimado} min`}
      — ${texto(pedido.modalidade.descricao)}
    </p>
    ${pedido.status === "CANCELADO" ? `<p class="cancelado">Este pedido foi cancelado pelo restaurante.</p>` : ""}
    <ol class="etapas">${etapas}</ol>
    <div class="cartao-pedido">
      ${pedido.itens.map(l => `<div class="resumo__linha"><span>${texto(l.descricao)}</span><span>${reais(l.subtotal)}</span></div>`).join("")}
      <div class="resumo__linha resumo__linha--total"><span>Total</span><span>${reais(r.total)}</span></div>
      <p class="resumo__nota">${texto(pedido.pagamento)}${pedido.troco ? ` — troco de ${reais(pedido.troco)}` : ""}</p>
    </div>
    <button class="botao botao--secundario" id="voltar-loja">Fazer outro pedido</button>`;

  $("#voltar-loja").onclick = voltarParaLoja;
  if (pedido.finalizado) clearInterval(temporizadorAcompanhamento);
}

async function voltarParaLoja() {
  clearInterval(temporizadorAcompanhamento);
  $("#tela-acompanhamento").hidden = true;
  $("#tela-loja").hidden = false;
  cardapio = await api("/cardapio"); // pode ter item esgotado agora
  desenharCardapio();
  mostrarLinkUltimoPedido();
}

function guardarUltimoPedido(id) {
  try { localStorage.setItem("ultimoPedido", String(id)); } catch { /* navegador sem storage */ }
}

function mostrarLinkUltimoPedido() {
  let id = null;
  try { id = localStorage.getItem("ultimoPedido"); } catch { /* ignora */ }
  $("#link-pedido").innerHTML = id
    ? `<a href="#" class="placa__link" id="acompanhar">Acompanhar pedido #${texto(id)}</a>` : "";
  if (id) $("#acompanhar").onclick = e => { e.preventDefault(); mostrarAcompanhamento(Number(id)); };
}

// ---------------- Eventos ----------------

function ligarEventos() {
  $("#cardapio").addEventListener("click", e => {
    const cartao = e.target.closest("[data-item]");
    if (cartao && !cartao.disabled) abrirItem(cartao.dataset.item);
  });

  $("#abas").addEventListener("click", e => {
    const aba = e.target.closest("[data-alvo]");
    if (!aba) return;
    document.querySelectorAll(".aba").forEach(a => a.setAttribute("aria-current", String(a === aba)));
    $(`#cat-${aba.dataset.alvo}`).scrollIntoView({ behavior: "smooth" });
  });

  $("#mais").onclick = () => { quantidadeJanela++; $("#quantidade").textContent = quantidadeJanela; };
  $("#menos").onclick = () => {
    quantidadeJanela = Math.max(1, quantidadeJanela - 1);
    $("#quantidade").textContent = quantidadeJanela;
  };
  $("#janela-item").addEventListener("close", () => {
    if ($("#janela-item").returnValue === "adicionar") adicionarDaJanela();
  });

  $("#sacola-itens").addEventListener("click", e => {
    const mais = e.target.closest("[data-mais]");
    const menos = e.target.closest("[data-menos]");
    if (mais) mudarSacola(() => { sacola[Number(mais.dataset.mais)].quantidade++; });
    if (menos) mudarSacola(() => {
      const i = Number(menos.dataset.menos);
      sacola[i].quantidade--;
      if (sacola[i].quantidade === 0) sacola.splice(i, 1);
    });
  });

  // Qualquer mudança no checkout recalcula no domínio.
  const recalcular = () => simular().catch(erro => avisar(erro.message));
  document.querySelectorAll("[name=modalidade], [name=pagamento]").forEach(r => r.addEventListener("change", () => {
    $("#campos-entrega").hidden = document.querySelector("[name=modalidade]:checked").value !== "ENTREGA";
    const pagamento = document.querySelector("[name=pagamento]:checked").value;
    $("#campo-parcelas").hidden = pagamento !== "CARTAO";
    $("#campo-troco").hidden = pagamento !== "DINHEIRO";
    recalcular();
  }));
  ["#bairro", "#parcelas"].forEach(s => $(s).addEventListener("change", recalcular));
  ["#endereco", "#valor-entregue", "#cliente"].forEach(s => $(s).addEventListener("input", recalcular));

  $("#fazer-pedido").onclick = fazerPedido;
  $("#barra-sacola").onclick = () => $("#sacola").classList.add("sacola--aberta");
  $("#fechar-sacola").onclick = () => $("#sacola").classList.remove("sacola--aberta");
}

iniciar().catch(erro => avisar(`Não foi possível carregar o cardápio: ${erro.message}`));
