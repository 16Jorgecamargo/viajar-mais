import Link from "next/link";
import { PaperWaveStack } from "@/components/art/paper-wave";
import { Brand } from "./brand";
import { partnerInviteItem, publicNav } from "./nav-config";

const accountLinks = [
  { href: "/entrar", label: "Entrar" },
  { href: "/cadastro", label: "Criar conta" },
  { href: "/conta/reservas", label: "Minhas reservas" },
];

export function PublicFooter() {
  return (
    <footer className="relative mt-24" data-surface="dark">
      <PaperWaveStack layers={["moss", "leaf", "forest"]} />
      <div className="relief-forest relative -mt-px overflow-hidden text-ink-on-dark">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 pb-12 pt-6 sm:px-8 md:grid-cols-[1.3fr_1fr_1fr]">
          <div className="flex max-w-sm flex-col gap-4">
            <Brand tone="dark" tagline="Hospedagens e experiências" />
            <p className="text-[1.02rem] leading-relaxed text-ink-on-dark-muted">
              Hospedagens, experiências e roteiros pelos 399 municípios do Paraná, do litoral aos Campos Gerais.
            </p>
            <Link
              href={partnerInviteItem.href}
              className="mt-1 inline-flex w-fit items-center gap-2 rounded-pill border border-cream-200/35 px-4 py-2 font-medium text-cream-200 transition-colors hover:bg-cream-200/10"
            >
              <partnerInviteItem.icon aria-hidden="true" className="size-4" />
              Receba viajantes como parceiro
            </Link>
          </div>
          <nav aria-label="Explorar">
            <h2 className="font-serif text-lg text-cream-200">Explorar</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {publicNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-ink-on-dark-muted transition-colors hover:text-cream-200 hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Sua conta">
            <h2 className="font-serif text-lg text-cream-200">Sua conta</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {accountLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-ink-on-dark-muted transition-colors hover:text-cream-200 hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="relative border-t border-cream-200/12">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-5 text-[0.92rem] text-ink-on-dark-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>© {new Date().getFullYear()} Viajar+. Projeto acadêmico de turismo no Paraná.</p>
            <nav aria-label="Institucional" className="flex flex-wrap gap-4">
              <Link href="/termos" className="hover:text-cream-200 hover:underline">Termos de uso</Link>
              <Link href="/privacidade" className="hover:text-cream-200 hover:underline">Privacidade</Link>
              <Link href="/contato" className="hover:text-cream-200 hover:underline">Contato</Link>
            </nav>
            <p>Pagamentos simulados para fins de demonstração.</p>
          </div>
        </div>
        <img
          src="/assets/images/foliage-right.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-10 hidden w-72 opacity-90 lg:block"
        />
      </div>
    </footer>
  );
}
