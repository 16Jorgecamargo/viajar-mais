import type { ReactNode } from "react";

interface LegalSection {
  title: string;
  body: ReactNode;
}

export function LegalPage({ title, intro, sections }: { title: string; intro: ReactNode; sections: LegalSection[] }) {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-8 px-5 pb-10 pt-12 sm:px-8">
      <header className="flex flex-col gap-3">
        <h1 className="font-display text-[clamp(2rem,4vw,2.8rem)] leading-tight text-forest-900">{title}</h1>
        <p className="text-[1.08rem] leading-relaxed text-ink-soft">{intro}</p>
      </header>
      {sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-2">
          <h2 className="font-serif text-[1.3rem] font-bold text-forest-900">{section.title}</h2>
          <div className="leading-relaxed text-ink-soft">{section.body}</div>
        </section>
      ))}
    </article>
  );
}
