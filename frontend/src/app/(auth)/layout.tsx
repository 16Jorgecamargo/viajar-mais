import type { ReactNode } from "react";
import { artAssets } from "@/components/art/assets";
import { GralhaFlight } from "@/components/art/gralha-flight";
import { PaperWave, PaperWaveStack } from "@/components/art/paper-wave";
import { SceneLayer } from "@/components/art/scene-layer";
import { Brand } from "@/components/shell/brand";

function AuthScene() {
  return (
    <aside aria-hidden="true" className="relative isolate hidden overflow-hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
      <div className="absolute inset-0 -z-20 bg-gradient-to-b from-[#f8d2a2] via-[#f4b77a] to-[#e99a5a]" />
      <SceneLayer src={artAssets.cloud} drift="cloud" className="-z-10 left-[10%] top-[16%] w-56 opacity-85" priority />
      <SceneLayer src={artAssets.cloud} drift="cloud" duration={84} delay={6} className="-z-10 right-[6%] top-[8%] w-40 opacity-70" />
      <GralhaFlight className="absolute right-[24%] top-[22%] w-28" />
      <div className="relative z-10 px-10 pt-9">
        <Brand tagline="Hospedagens e experiências" />
      </div>
      <div className="relative mt-auto">
        <img src={artAssets.duskRange} alt="" className="absolute bottom-[74%] left-[-35%] -z-10 h-auto w-[175%] max-w-none" />
        <img
          src={artAssets.vistaMata}
          alt=""
          className="absolute bottom-[62%] right-[-4%] -z-10 w-[92%] max-w-[44rem] drop-shadow-[0_14px_16px_rgb(20_30_10/0.4)]"
        />
        <PaperWaveStack layers={["moss", "leaf", "forest"]} crest="clamp(40px, 4.4vw, 64px)" />
        <div className="relief-forest -mt-px px-10 pb-12 pt-4 text-ink-on-dark">
          <p className="max-w-sm font-serif text-[1.55rem] font-bold italic leading-snug text-cream-200">
            Do litoral aos Campos Gerais, cada viagem começa com um bom pouso.
          </p>
          <p className="mt-3 max-w-sm text-[1.02rem] text-ink-on-dark-muted">
            Hospedagens, experiências e roteiros pelos 399 municípios do Paraná.
          </p>
        </div>
      </div>
    </aside>
  );
}

function MobileBanner() {
  return (
    <div aria-hidden="true" className="relative isolate h-48 overflow-hidden lg:hidden">
      <div className="absolute inset-0 -z-20 bg-gradient-to-b from-[#f8d2a2] to-[#f0a868]" />
      <img src={artAssets.duskRange} alt="" className="absolute bottom-4 left-1/2 -z-10 h-auto w-[46rem] max-w-none -translate-x-1/2" />
      <GralhaFlight className="absolute right-5 top-3 w-16" />
      <PaperWave tone="cream" crest="34px" className="absolute inset-x-0 -bottom-px" />
    </div>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <AuthScene />
      <div className="relative flex min-h-dvh flex-col">
        <MobileBanner />
        <div className="absolute left-5 top-5 lg:hidden">
          <Brand />
        </div>
        <main id="conteudo" className="flex flex-1 items-start justify-center px-5 pb-14 pt-2 sm:px-10 lg:items-center lg:py-14">
          <div className="w-full max-w-[34rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}
