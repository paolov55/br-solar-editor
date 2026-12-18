"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { EVENTO_MOMENTO_CHAVE } from "@/lib/cobranca/momento-chave";

/** Pop-up de pagamento pendente (período de carência): a cada página aberta e nos momentos-chave. */
export function PopupPendencia() {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(true);
  const [rotaAnterior, setRotaAnterior] = useState(pathname);

  // nova página aberta → o pop-up volta (menos na tela de pagamentos, onde a pessoa já está resolvendo)
  if (pathname !== rotaAnterior) {
    setRotaAnterior(pathname);
    setAberto(!pathname.startsWith("/pagamentos"));
  }

  useEffect(() => {
    const abrir = () => setAberto(true);
    window.addEventListener(EVENTO_MOMENTO_CHAVE, abrir);
    return () => window.removeEventListener(EVENTO_MOMENTO_CHAVE, abrir);
  }, []);

  if (!aberto || pathname.startsWith("/pagamentos")) return null;
  return (
    <div className="no-print fixed inset-0 z-[60] bg-black/45 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl p-6 max-w-md w-full flex flex-col gap-3" role="alertdialog" aria-labelledby="pend-titulo">
        <h3 id="pend-titulo" className="font-cond text-[26px] font-extrabold leading-none m-0">
          Pagamento pendente
        </h3>
        <p className="m-0 text-[15px] text-[#555] leading-snug">
          Sua mensalidade está em aberto. Regularize o pagamento, ou o acesso à plataforma pode ser cortado.
        </p>
        <div className="flex gap-2 justify-end mt-2">
          <button
            onClick={() => setAberto(false)}
            className="cursor-pointer rounded-lg px-4 py-2.5 text-[14.5px] font-semibold border bg-[#f3f3f5] border-line"
          >
            Continuar
          </button>
          <Link
            href="/pagamentos"
            onClick={() => setAberto(false)}
            className="rounded-lg px-4 py-2.5 text-[14.5px] font-bold border bg-brand text-ink border-brand"
          >
            Pagar agora
          </Link>
        </div>
      </div>
    </div>
  );
}
