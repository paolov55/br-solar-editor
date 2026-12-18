import { arredondaEconomia, brl, iso } from "@/lib/format";

export type TipoCobranca = "consumo" | "fixa";

export type Cliente = {
  id: string;
  nome: string;
  doc: string;
  endereco: string;
  tipo: TipoCobranca;
  tarifa: number;
  desconto: number;
  diaVenc: number;
  concessionaria: string;
  contratado: number;
  taxaMinima: number;
};

export type ContaPagamento = {
  id: string;
  apelido: string;
  padrao: boolean;
  pix: string;
  favorecido: string;
  banco: string;
  agencia: string;
  conta: string;
  tipoConta: string;
};

/** Conta (unidade consumidora) de um cliente com várias contas na mesma fatura. */
export type ContaConsumo = {
  kwh: number | string;
  valorRef: number | string;
  extras?: Lancamento[];
};

/** Campo livre da fatura (ex.: "CIP - municipal GD"): taxa soma ao total, desconto subtrai. Entra depois do desconto % (subtotal), salvo `descontar`. */
export type Lancamento = {
  nome: string;
  valor: number | string;
  tipo: "taxa" | "desconto";
  /** o desconto % do cliente também vale para este lançamento (padrão: não) */
  descontar?: boolean;
};

function efeitoExtra(x: Lancamento, fator?: number) {
  const v = (x.tipo === "desconto" ? -1 : 1) * (Number(x.valor) || 0);
  return x.descontar && fator !== undefined ? v * fator : v;
}

/** Soma dos lançamentos (taxa soma, desconto subtrai). Com `fator`, os marcados `descontar` também recebem o desconto %. */
export function saldoExtras(lista?: Lancamento[], fator?: number) {
  return (lista ?? []).reduce((acc, x) => acc + efeitoExtra(x, fator), 0);
}

export type Fatura = {
  id: string; // "" enquanto não salva
  clienteId: string;
  pagamentoId: string;
  nome: string;
  doc: string;
  endereco: string;
  mes: string; // "YYYY-MM"
  vencimento: string; // "YYYY-MM-DD"
  tipo: TipoCobranca;
  kwh: number;
  tarifa: number;
  valorRef: number | null; // null → kwh × tarifa
  contas?: ContaConsumo[]; // 2+ contas → kwh e valorRef acima são a soma delas
  extras?: Lancamento[]; // fatura de uma conta ou fixa (com 2+ contas, cada conta tem os seus)
  desconto: number;
  concessionaria: string;
  contratado: number;
  taxaMinima: number;
  pix: string;
  favorecido: string;
  banco: string;
  agencia: string;
  conta: string;
  tipoConta: string;
  criada: string | null;
  alterada: string | null;
};

export const BANCO_PADRAO = {
  pix: "67.146.854/0001-51",
  favorecido: "BRF ENERGY SOLUCOES EM ENERGIA RENOVÁVEL",
  banco: "Banco Santander - 033",
  agencia: "3749",
  conta: "13.005862-8",
  tipoConta: "Conta Corrente",
};

export function refDe(f: Pick<Fatura, "valorRef" | "kwh" | "tarifa">) {
  if (f.valorRef !== null && f.valorRef !== undefined) return Number(f.valorRef) || 0;
  return (Number(f.kwh) || 0) * (Number(f.tarifa) || 0);
}

const fatorDesc = (f: Fatura) => 1 - (Number(f.desconto) || 0) / 100;

/** Consumo já com o desconto do cliente (fixa: contratado + taxa mínima). */
export function subtotalDe(f: Fatura) {
  if (f.tipo === "fixa") return (Number(f.contratado) || 0) + (Number(f.taxaMinima) || 0);
  if (f.contas && f.contas.length >= 2) {
    return (
      f.contas.reduce((acc, c) => acc + refDe({ valorRef: Number(c.valorRef) || 0, kwh: Number(c.kwh) || 0, tarifa: f.tarifa }), 0) * fatorDesc(f)
    );
  }
  return refDe(f) * fatorDesc(f);
}

export function extrasDe(f: Fatura) {
  if (f.tipo === "fixa") return saldoExtras(f.extras);
  if (f.contas && f.contas.length >= 2) return f.contas.reduce((acc, c) => acc + saldoExtras(c.extras, fatorDesc(f)), 0);
  return saldoExtras(f.extras, fatorDesc(f));
}

export function totalDe(f: Fatura) {
  return subtotalDe(f) + extrasDe(f);
}

export function calcular(f: Fatura | null) {
  if (!f) return { valorRef: 0, descontoValor: 0, total: 0 };
  if (f.tipo === "fixa") return { valorRef: 0, descontoValor: 0, total: totalDe(f) };
  const valorRef = refDe(f);
  return { valorRef, descontoValor: valorRef - subtotalDe(f), total: totalDe(f) };
}

export function msgEconomia(f: Fatura | null) {
  if (!f) return "";
  if (f.tipo === "fixa") return "Parabéns! Você economizou bastante esse mês!";
  const c = calcular(f);
  const eco = arredondaEconomia(Math.max(0, c.descontoValor));
  return `Parabéns! Sua economia em relação ao valor da ${f.concessionaria || "Neoenergia"} foi de mais de ${brl(eco)}.`;
}

export function mesAtual() {
  const dt = new Date();
  return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0");
}

/** Vencimento = dia `diaVenc` do mês seguinte à referência. */
export function vencimentoDe(mes: string, diaVenc: number) {
  const [a, m] = mes.split("-").map(Number);
  const prox = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
  return `${prox}-${String(diaVenc).padStart(2, "0")}`;
}

export function novaFatura(pag: ContaPagamento): Fatura {
  const mes = mesAtual();
  return {
    id: "",
    clienteId: "",
    pagamentoId: pag.id,
    nome: "",
    doc: "",
    endereco: "",
    mes,
    vencimento: vencimentoDe(mes, 10),
    tipo: "consumo",
    kwh: 0,
    tarifa: 1.37,
    valorRef: null,
    desconto: 30,
    concessionaria: "Neoenergia",
    contratado: 0,
    taxaMinima: 0,
    pix: pag.pix,
    favorecido: pag.favorecido,
    banco: pag.banco,
    agencia: pag.agencia,
    conta: pag.conta,
    tipoConta: pag.tipoConta,
    criada: null,
    alterada: null,
  };
}

export function faturaDeCliente(c: Cliente, mes: string, pag: ContaPagamento, extras: Partial<Fatura> = {}): Fatura {
  return {
    ...novaFatura(pag),
    clienteId: c.id,
    nome: c.nome,
    doc: c.doc,
    endereco: c.endereco,
    mes,
    vencimento: vencimentoDe(mes, c.diaVenc),
    tipo: c.tipo,
    tarifa: c.tarifa,
    desconto: c.desconto,
    concessionaria: c.concessionaria,
    contratado: c.contratado,
    taxaMinima: c.taxaMinima,
    ...extras,
  };
}

export { iso };
