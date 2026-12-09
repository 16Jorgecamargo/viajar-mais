"use client";

import { Bed, Copy, Info, MoreHorizontal, Pencil, Share2, Tent, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { GuideSection } from "./section";

export function OverlaysSection() {
  const [tab, setTab] = useState("stays");
  const [sort, setSort] = useState("relevance");
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  return (
    <GuideSection id="sobreposicoes" title="Diálogos, menus e abas" description="Abrem com papel deslizando e leve rotação; fecham rápido. Foco preso dentro do diálogo e devolvido ao gatilho.">
      <div className="flex flex-wrap items-start gap-4">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="paper">Abrir diálogo</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cancelar reserva?</DialogTitle>
              <DialogDescription>A política flexível devolve o valor integral até 48 horas antes da entrada.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Manter reserva</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="destructive">Cancelar reserva</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="paper">Abrir painel lateral</Button>
          </SheetTrigger>
          <SheetContent side="right">
            <div className="flex flex-col gap-3 p-6 pt-8">
              <SheetTitle className="font-serif text-2xl font-bold text-forest-900">Filtros</SheetTitle>
              <SheetDescription className="text-ink-soft">No celular, os filtros da busca abrem neste painel.</SheetDescription>
            </div>
          </SheetContent>
        </Sheet>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton label="Mais ações" variant="paper">
              <MoreHorizontal aria-hidden="true" />
            </IconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Roteiro</DropdownMenuLabel>
            <DropdownMenuItem>
              <Pencil aria-hidden="true" />
              Renomear
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Copy aria-hidden="true" />
              Duplicar
            </DropdownMenuItem>
            <DropdownMenuItem disabled>
              <Share2 aria-hidden="true" />
              Compartilhar
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={onlyAvailable} onCheckedChange={(value) => setOnlyAvailable(value === true)}>
              Só com vagas
            </DropdownMenuCheckboxItem>
            <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
              <DropdownMenuRadioItem value="relevance">Mais relevantes</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="price">Menor preço</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem tone="danger">
              <Trash2 aria-hidden="true" />
              Excluir roteiro
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost">
              <Info aria-hidden="true" />
              Como funciona o pagamento
            </Button>
          </PopoverTrigger>
          <PopoverContent>
            <p className="font-semibold text-forest-900">Pagamento simulado</p>
            <p className="mt-1 text-[0.95rem] text-ink-soft">Nenhum valor é cobrado. Use os cartões de teste para aprovar ou recusar.</p>
          </PopoverContent>
        </Popover>

        <Tooltip content="Guarde para ver depois">
          <IconButton label="Favoritar" variant="paper">
            <Tent aria-hidden="true" />
          </IconButton>
        </Tooltip>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button variant="paper" onClick={() => toast.success("Roteiro salvo", { description: "Você encontra ele em Meus roteiros." })}>
          Aviso de sucesso
        </Button>
        <Button variant="paper" onClick={() => toast.error("Não foi possível conectar. Tente novamente.")}>
          Aviso de erro
        </Button>
        <Button variant="paper" onClick={() => toast.warning("Sua reserva expira em 10 minutos.")}>
          Aviso de atenção
        </Button>
        <Button variant="paper" onClick={() => toast.info("Novas datas abertas para o trem da serra.")}>
          Aviso informativo
        </Button>
      </div>

      <div className="mt-8">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList aria-label="Tipo de busca">
            <TabsTrigger value="stays">
              <Bed aria-hidden="true" className="size-4" />
              Hospedagens
            </TabsTrigger>
            <TabsTrigger value="experiences">
              <Tent aria-hidden="true" className="size-4" />
              Experiências
            </TabsTrigger>
            <TabsTrigger value="disabled" disabled>
              Pacotes
            </TabsTrigger>
          </TabsList>
          <TabsContent value="stays">
            <p className="text-ink-soft">Pousadas, chalés e hotéis com preço do período escolhido.</p>
          </TabsContent>
          <TabsContent value="experiences">
            <p className="text-ink-soft">Trilhas, passeios de trem, rafting e gastronomia com sessões no calendário.</p>
          </TabsContent>
        </Tabs>
      </div>
    </GuideSection>
  );
}
