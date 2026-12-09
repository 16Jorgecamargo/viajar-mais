import { CalendarRange, ChartColumn, ClipboardList, MessageSquareText } from "lucide-react";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { PaperWave } from "@/components/art/paper-wave";

const steps = [
  {
    art: "/assets/images/journey/benefit-map.webp",
    title: "Envie a solicitação",
    text: "Conte o que você oferece, informe CPF ou CNPJ e um telefone comercial.",
  },
  {
    art: "/assets/images/journey/compass.webp",
    title: "Nossa equipe analisa",
    text: "Conferimos os dados e respondemos por notificação e e-mail, com o motivo se algo precisar de ajuste.",
  },
  {
    art: "/assets/images/journey/benefit-view.webp",
    title: "Publique e receba reservas",
    text: "Com a parceria aprovada, você cadastra anúncios, define preços e acompanha tudo pelo painel.",
  },
];

const tools = [
  { icon: ClipboardList, title: "Reservas recebidas", text: "Confirmações, participantes e conclusão em uma lista só." },
  { icon: CalendarRange, title: "Calendário de disponibilidade", text: "Bloqueie datas e ajuste preços por período." },
  { icon: MessageSquareText, title: "Avaliações", text: "Leia o que os viajantes acharam e responda publicamente." },
  { icon: ChartColumn, title: "Relatórios", text: "Ocupação, reservas e faturamento por período." },
];

export function PartnerSteps() {
  return (
    <section aria-labelledby="partner-steps-title" className="mx-auto max-w-7xl px-5 sm:px-8">
      <h2 id="partner-steps-title" className="font-display text-[clamp(1.9rem,3.4vw,2.7rem)] text-forest-900">
        Como funciona
      </h2>
      <RevealGroup as="ul" className="mt-8 grid gap-5 md:grid-cols-3">
        {steps.map((step, index) => (
          <RevealItem as="li" key={step.title} className="paper-light relative flex flex-col gap-3 rounded-card border border-cream-500/80 p-6 shadow-[var(--shadow-paper)]">
            <span className="relief-forest absolute left-5 top-5 grid size-9 place-items-center rounded-full font-serif text-lg font-bold text-cream-200">
              {index + 1}
            </span>
            <img src={step.art} alt="" aria-hidden="true" className="h-24 w-auto self-center object-contain drop-shadow-[0_6px_8px_rgb(48_30_8/0.25)]" />
            <h3 className="font-serif text-[1.3rem] font-bold text-forest-900">{step.title}</h3>
            <p className="text-[1rem] text-ink-soft">{step.text}</p>
          </RevealItem>
        ))}
      </RevealGroup>
    </section>
  );
}

export function PartnerTools() {
  return (
    <section aria-labelledby="partner-tools-title" className="relative mt-20" data-surface="dark">
      <PaperWave tone="forest" />
      <div className="relief-forest -mt-px">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div className="flex flex-col gap-4">
            <h2 id="partner-tools-title" className="font-display text-[clamp(1.9rem,3.4vw,2.7rem)] leading-tight text-cream-200">
              Um painel feito para quem recebe viajantes
            </h2>
            <p className="max-w-[46ch] text-[1.06rem] text-ink-on-dark-muted">
              Nada de planilhas soltas. As reservas feitas na Viajar+ chegam organizadas, com os dados que você precisa para preparar a chegada.
            </p>
          </div>
          <RevealGroup as="ul" className="grid gap-4 sm:grid-cols-2">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <RevealItem as="li" key={tool.title} className="flex gap-4 rounded-card border border-cream-200/15 bg-forest-950/35 p-5">
                  <Icon aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-orange-300" />
                  <div className="flex flex-col gap-1">
                    <h3 className="text-[1.1rem] font-semibold text-cream-100">{tool.title}</h3>
                    <p className="text-[0.98rem] text-ink-on-dark-muted">{tool.text}</p>
                  </div>
                </RevealItem>
              );
            })}
          </RevealGroup>
        </div>
      </div>
      <PaperWave tone="forest" flip className="-mt-px" />
    </section>
  );
}
