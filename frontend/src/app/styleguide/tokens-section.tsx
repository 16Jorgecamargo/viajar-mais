import { GuideSection } from "./section";

const palette = [
  { name: "Verde-mata", token: "forest-900", hex: "#0a3a2c", className: "bg-forest-900", dark: true },
  { name: "Verde-mata profundo", token: "forest-950", hex: "#06281f", className: "bg-forest-950", dark: true },
  { name: "Verde-musgo", token: "moss-600", hex: "#4f7a1f", className: "bg-moss-600", dark: true },
  { name: "Musgo claro", token: "moss-100", hex: "#e3ebcd", className: "bg-moss-100" },
  { name: "Laranja", token: "orange-500", hex: "#e8741e", className: "bg-orange-500" },
  { name: "Laranja claro", token: "orange-100", hex: "#fbdcbc", className: "bg-orange-100" },
  { name: "Terracota", token: "terracotta-600", hex: "#c9470c", className: "bg-terracotta-600", dark: true },
  { name: "Terracota texto", token: "terracotta-700", hex: "#a33a08", className: "bg-terracotta-700", dark: true },
  { name: "Creme", token: "cream-200", hex: "#fbe6c8", className: "bg-cream-200" },
  { name: "Papel claro", token: "cream-50", hex: "#fffaf1", className: "bg-cream-50" },
  { name: "Azul-petróleo", token: "petrol-700", hex: "#0f5a66", className: "bg-petrol-700", dark: true },
  { name: "Tinta", token: "ink", hex: "#0b3023", className: "bg-ink", dark: true },
  { name: "Tinta suave", token: "ink-muted", hex: "#6b5839", className: "bg-ink-muted", dark: true },
  { name: "Perigo", token: "danger-600", hex: "#b3261e", className: "bg-danger-600", dark: true },
];

const surfaces = [
  { name: "paper", className: "paper" },
  { name: "paper-light", className: "paper-light" },
  { name: "relief-forest", className: "relief-forest text-cream-200" },
  { name: "relief-moss", className: "relief-moss text-white" },
  { name: "relief-clay", className: "relief-clay text-white" },
  { name: "relief-petrol", className: "relief-petrol text-white" },
];

export function TokensSection() {
  return (
    <>
      <GuideSection id="cores" title="Cores" description="Paleta oficial e tons derivados. Pares de texto conferidos em AA: tinta sobre creme 12:1, branco sobre terracota 4,8:1, branco sobre musgo 5,1:1, creme sobre verde-mata 10,4:1.">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {palette.map((color) => (
            <li key={color.token} className="overflow-hidden rounded-field border border-cream-500 bg-cream-50">
              <div className={`h-16 ${color.className}`} />
              <div className="px-3 py-2">
                <p className="text-[0.92rem] font-semibold text-forest-900">{color.name}</p>
                <p className="text-[0.85rem] text-ink-muted">{color.token}</p>
                <p className="text-[0.85rem] text-ink-muted">{color.hex}</p>
              </div>
            </li>
          ))}
        </ul>
      </GuideSection>
      <GuideSection id="superficies" title="Superfícies e relevo" description="Texturas de papel e relevo vindas da landing. Use relevo em ações e faixas; papel liso em formulários e tabelas.">
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {surfaces.map((surface) => (
            <li key={surface.name} className={`flex h-28 items-end rounded-card p-3 shadow-[var(--shadow-paper)] ${surface.className}`}>
              <span className="text-[0.92rem] font-semibold">{surface.name}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="paper-light rounded-card p-5 shadow-[var(--shadow-paper)]">shadow-paper</div>
          <div className="paper-light rounded-card p-5 shadow-[var(--shadow-lift)]">shadow-lift</div>
          <div className="paper-light rounded-card p-5 shadow-[var(--shadow-float)]">shadow-float</div>
        </div>
      </GuideSection>
      <GuideSection id="tipografia" title="Tipografia" description="Source Serif 4 em itálico 800 para display e 700 para títulos; Fira Sans Condensed 400/500/600 para texto e interface.">
        <div className="flex flex-col gap-5">
          <p className="font-display text-[3.4rem] leading-none text-forest-900">Serra do Mar ao entardecer</p>
          <h1 className="text-[2.4rem]">Hospedagens em Morretes</h1>
          <h2 className="text-[1.75rem]">Café colonial e trem da serra</h2>
          <h3 className="text-xl">Chalé entre araucárias</h3>
          <p className="max-w-[64ch] text-[1.08rem] leading-relaxed text-ink-soft">
            Texto corrido em Fira Sans Condensed 400, 17 px, entrelinha 1,5. A largura de linha fica abaixo de 70 caracteres para manter a leitura confortável em descrições de hospedagens e experiências.
          </p>
          <p className="text-[0.95rem] font-semibold text-forest-900">Rótulo 600, 15 px</p>
          <p className="text-[0.92rem] text-ink-muted">Texto de apoio 400, 14,7 px</p>
        </div>
      </GuideSection>
    </>
  );
}
