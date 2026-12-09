"use client";

import { useState } from "react";
import { artAssets } from "@/components/art/assets";
import { GralhaFlight } from "@/components/art/gralha-flight";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { PaperSurface } from "@/components/art/paper-surface";
import { PaperWave, PaperWaveStack, type WaveTone } from "@/components/art/paper-wave";
import { SceneLayer } from "@/components/art/scene-layer";
import { Postmark, Stamp } from "@/components/art/stamp";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { GuideSection } from "./section";

const waveTones: { tone: WaveTone; base: string }[] = [
  { tone: "paper", base: "bg-cream-100" },
  { tone: "forest", base: "bg-forest-900" },
  { tone: "clay", base: "bg-[#cf5a12]" },
  { tone: "moss", base: "bg-[#7c8c22]" },
  { tone: "leaf", base: "bg-[#2c6a39]" },
];

export function ArtSection() {
  const [stampKey, setStampKey] = useState(0);
  return (
    <>
      <GuideSection id="ondas" title="Ondas de papel" description="Separação entre faixas sempre com onda em camadas, usando as máscaras e as artes da landing.">
        <div className="grid items-start gap-4 md:grid-cols-2">
          {waveTones.map(({ tone, base }) => (
            <div key={tone} className="overflow-hidden rounded-card bg-[#f4d2a7]">
              <div className="h-10" />
              <PaperWave tone={tone} crest="44px" />
              <div className={`-mt-px flex h-14 items-center px-4 text-[0.92rem] font-semibold ${tone === "paper" ? "text-forest-900" : "text-white"} ${base}`}>{tone}</div>
            </div>
          ))}
          <div className="overflow-hidden rounded-card bg-[#f4d2a7]">
            <div className="h-6" />
            <PaperWaveStack layers={["moss", "leaf", "forest"]} crest="44px" />
            <div className="relief-forest -mt-px flex h-14 items-center px-4 text-[0.92rem] font-semibold text-cream-200">Pilha musgo, folha e mata</div>
          </div>
        </div>
      </GuideSection>

      <GuideSection id="cabecalhos" title="Cabeçalhos ilustrados" description="Público é o mais ilustrado; turista acolhedor; parceiro com faixa fina; admin sóbrio em verde-mata.">
        <div className="flex flex-col gap-8">
          <div className="overflow-hidden rounded-sheet border border-cream-500">
            <IllustratedHeader
              title="Hospedagens no Paraná"
              description="Pousadas, chalés e hotéis do litoral aos Campos Gerais, com preço do período escolhido."
              actions={<Button>Buscar hospedagens</Button>}
            />
          </div>
          <IllustratedHeader variant="account" title="Olá, viajante" description="Sua próxima viagem, pontos e avisos recentes ficam aqui." />
          <IllustratedHeader variant="partner" title="Reservas recebidas" description="Confirme chegadas e acompanhe participantes das sessões." actions={<Button variant="secondary">Exportar período</Button>} />
          <IllustratedHeader variant="admin" title="Moderação de anúncios" description="Anúncios enviados para análise aguardam aprovação." />
        </div>
      </GuideSection>

      <GuideSection id="ilustracao" title="Camadas, gralha e carimbos" description="Árvores nunca reagem ao mouse; nuvens derivam devagar. A gralha mostra uma asa por quadro.">
        <div className="grid gap-6 lg:grid-cols-3">
          <PaperSurface tone="light" radius="sheet" elevation="raised" className="relative h-64 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-orange-100 to-cream-200" />
            <SceneLayer src={artAssets.cloud} drift="cloud" duration={30} className="left-4 top-6 w-32" />
            <SceneLayer src={artAssets.landmarkAraucaria} drift="breeze" className="bottom-4 left-1/2 w-48 -translate-x-1/2" />
            <span className="absolute bottom-3 left-4 text-[0.85rem] font-semibold text-ink-muted">SceneLayer: nuvem e brisa</span>
          </PaperSurface>
          <PaperSurface tone="forest" radius="sheet" elevation="raised" className="flex h-64 flex-col items-center justify-center gap-2">
            <GralhaFlight className="w-36" label="Gralha-azul voando" />
            <span className="text-[0.85rem] font-semibold text-cream-200/80">GralhaFlight</span>
          </PaperSurface>
          <PaperSurface tone="light" radius="sheet" elevation="raised" className="flex h-64 flex-col items-center justify-center gap-3">
            <div key={stampKey} className="flex items-center gap-4">
              <Stamp className="w-24" />
              <Postmark className="[&_img]:w-40" />
            </div>
            <Button size="sm" variant="paper" onClick={() => setStampKey((value) => value + 1)}>
              Carimbar de novo
            </Button>
          </PaperSurface>
        </div>
        <Reveal className="mt-8">
          <PaperSurface tone="moss" radius="card" elevation="raised" className="p-6">
            <p className="font-serif text-xl font-bold">Seção revelada ao entrar na tela</p>
            <p className="text-white/90">Reveal anima uma vez, com subida curta; respeita movimento reduzido.</p>
          </PaperSurface>
        </Reveal>
      </GuideSection>
    </>
  );
}
