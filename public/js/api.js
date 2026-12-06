// Comunicação com o servidor e pequenos utilitários de tela.
// Nada de regra de negócio aqui: o navegador pergunta, o domínio (no servidor) decide.

export async function api(caminho, corpo) {
  const resposta = await fetch(`/api${caminho}`, {
    method: corpo === undefined ? "GET" : "POST",
    headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo)
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    // Mensagem da regra de negócio que o domínio lançou (ex.: "Bacon não pode ser adicionado...")
    throw new Error(dados.erro ?? "Algo deu errado. Tente de novo.");
  }

  return dados;
}

/** Centavos → "R$ 12,90" */
export function reais(centavos) {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function hora(dataIso) {
  return new Date(dataIso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function avisar(mensagem, tipo = "erro") {
  let caixa = document.querySelector(".toasts");
  if (!caixa) {
    caixa = document.createElement("div");
    caixa.className = "toasts";
    caixa.setAttribute("role", "status");
    document.body.append(caixa);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast--${tipo}`;
  toast.textContent = mensagem;
  caixa.append(toast);
  setTimeout(() => toast.remove(), 4000);
}

/** Escapa texto para usar dentro de HTML com segurança. */
export function texto(valor) {
  const div = document.createElement("div");
  div.textContent = String(valor);
  return div.innerHTML;
}
