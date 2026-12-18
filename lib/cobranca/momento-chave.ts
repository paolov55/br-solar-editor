/** Avisa o pop-up de pendência que o usuário fez algo importante (salvar, exportar). Sem pendência, ninguém escuta. */
export const EVENTO_MOMENTO_CHAVE = "brsolar:momento-chave";

export function avisarMomentoChave() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENTO_MOMENTO_CHAVE));
}
