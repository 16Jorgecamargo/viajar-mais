"use client";

import { IllustratedHeader } from "@/components/art/illustrated-header";
import { ArtSection } from "./art-section";
import { ControlsSection } from "./controls-section";
import { DataSection } from "./data-section";
import { OverlaysSection } from "./overlays-section";
import { StatesSection } from "./states-section";
import { TokensSection } from "./tokens-section";

const sections = [
  { id: "cores", label: "Cores" },
  { id: "superficies", label: "Superfícies" },
  { id: "tipografia", label: "Tipografia" },
  { id: "botoes", label: "Botões" },
  { id: "campos", label: "Campos" },
  { id: "sobreposicoes", label: "Diálogos e menus" },
  { id: "selos", label: "Selos" },
  { id: "cartoes", label: "Cartões" },
  { id: "tabela", label: "Tabela e etapas" },
  { id: "filtros", label: "Filtros" },
  { id: "estados", label: "Estados" },
  { id: "ondas", label: "Ondas" },
  { id: "cabecalhos", label: "Cabeçalhos" },
  { id: "ilustracao", label: "Ilustração" },
];

export function StyleguideContent() {
  return (
    <>
      <IllustratedHeader
        title="Guia de estilo Viajar+"
        description="Componentes, tokens e arte em todos os estados. Página visível apenas em desenvolvimento."
        scene="falls"
      />
      <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label="Seções do guia" className="hidden lg:block">
          <ul className="sticky top-28 flex flex-col gap-0.5 border-l-2 border-cream-500 py-2">
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="block py-1 pl-4 text-[0.98rem] text-ink-soft transition-colors hover:text-terracotta-700">
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          <TokensSection />
          <ControlsSection />
          <OverlaysSection />
          <DataSection />
          <StatesSection />
          <ArtSection />
        </div>
      </div>
    </>
  );
}
