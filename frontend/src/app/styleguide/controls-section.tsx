"use client";

import { Heart, Search, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker, DateRangePicker } from "@/components/ui/date-picker";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioChoice, RadioGroup } from "@/components/ui/radio-group";
import { RatingInput } from "@/components/ui/rating-stars";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { forcedFocus, GuideSection, StateRow } from "./section";

const buttonVariantsList = [
  { variant: "primary", label: "Reservar", hover: "bg-terracotta-700" },
  { variant: "secondary", label: "Salvar roteiro", hover: "bg-moss-700" },
  { variant: "paper", label: "Ver detalhes", hover: "bg-cream-200" },
  { variant: "ghost", label: "Cancelar", hover: "bg-forest-900/8" },
  { variant: "link", label: "Política de cancelamento", hover: "decoration-petrol-700" },
  { variant: "destructive", label: "Excluir conta", hover: "bg-danger-700" },
] as const;

export function ControlsSection() {
  const [date, setDate] = useState<Date | undefined>();
  const [range, setRange] = useState<DateRange | undefined>();
  const [rating, setRating] = useState<number | null>(4);
  const [stayType, setStayType] = useState("chale");
  const today = new Date();
  return (
    <>
      <GuideSection id="botoes" title="Botões" description="Primário em terracota com relevo de barro, secundário em musgo. Botões sempre com verbo.">
        <div className="flex flex-col gap-8">
          {buttonVariantsList.map((item) => (
            <div key={item.variant} className="grid gap-4 sm:grid-cols-5">
              <StateRow label="Padrão">
                <Button variant={item.variant}>{item.label}</Button>
              </StateRow>
              <StateRow label="Hover">
                <Button variant={item.variant} className={item.hover}>
                  {item.label}
                </Button>
              </StateRow>
              <StateRow label="Foco">
                <Button variant={item.variant} className={forcedFocus}>
                  {item.label}
                </Button>
              </StateRow>
              <StateRow label="Desabilitado">
                <Button variant={item.variant} disabled>
                  {item.label}
                </Button>
              </StateRow>
              <StateRow label="Carregando">
                <Button variant={item.variant} loading loadingText="Salvando…">
                  {item.label}
                </Button>
              </StateRow>
            </div>
          ))}
          <StateRow label="Tamanhos e ícones">
            <Button size="sm">Pequeno</Button>
            <Button size="md">
              <Search aria-hidden="true" />
              Buscar
            </Button>
            <Button size="lg">
              <Send aria-hidden="true" />
              Enviar pedido
            </Button>
            <IconButton label="Favoritar" variant="paper">
              <Heart aria-hidden="true" />
            </IconButton>
            <IconButton label="Favoritar" variant="primary">
              <Heart aria-hidden="true" />
            </IconButton>
            <IconButton label="Remover" variant="ghost">
              <Trash2 aria-hidden="true" />
            </IconButton>
            <IconButton label="Enviando" variant="paper" loading>
              <Send aria-hidden="true" />
            </IconButton>
          </StateRow>
        </div>
      </GuideSection>

      <GuideSection id="campos" title="Campos de formulário" description="Superfície creme lisa, contorno visível, erro com ícone e texto ligado por aria-describedby.">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <FormField label="Destino" hint="Cidade ou região do Paraná">
            {(field) => <Input {...field} placeholder="Ex.: Morretes" leading={<Search aria-hidden="true" />} />}
          </FormField>
          <FormField label="Com foco">
            {(field) => <Input {...field} defaultValue="Ilha do Mel" className="border-petrol-700 ring-4 ring-petrol-700/20" />}
          </FormField>
          <FormField label="Desabilitado">
            {(field) => <Input {...field} defaultValue="Curitiba" disabled />}
          </FormField>
          <FormField label="E-mail" error="Informe um e-mail válido" required>
            {(field) => <Input {...field} defaultValue="viajante@" />}
          </FormField>
          <FormField label="Mensagem ao anfitrião" className="md:col-span-2">
            {(field) => <Textarea {...field} placeholder="Conte o horário previsto de chegada" />}
          </FormField>
          <FormField label="Tipo de hospedagem">
            {(field) => (
              <Select defaultValue="pousada">
                <SelectTrigger {...field}>
                  <SelectValue placeholder="Escolha" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Hospedagens</SelectLabel>
                    <SelectItem value="pousada">Pousada</SelectItem>
                    <SelectItem value="chale">Chalé</SelectItem>
                    <SelectItem value="hotel">Hotel</SelectItem>
                    <SelectItem value="resort" disabled>
                      Resort
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          </FormField>
          <FormField label="Data da experiência">
            {(field) => <DatePicker {...field} value={date} onChange={setDate} disabledDays={{ before: today }} fromDate={today} />}
          </FormField>
          <FormField label="Período da estadia" hint="Mínimo de uma noite">
            {(field) => <DateRangePicker {...field} value={range} onChange={setRange} disabledDays={{ before: today }} fromDate={today} />}
          </FormField>
          <FormField label="Período com erro" error="A saída precisa ser depois da entrada">
            {(field) => <DateRangePicker {...field} value={undefined} onChange={() => undefined} />}
          </FormField>
        </div>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          <div className="flex flex-col gap-3">
            <p className="text-[0.85rem] font-semibold text-ink-muted">Caixas de seleção</p>
            <div className="flex items-center gap-3">
              <Checkbox id="sg-check-1" defaultChecked />
              <Label htmlFor="sg-check-1" className="font-normal">
                Café da manhã incluso
              </Label>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox id="sg-check-2" />
              <Label htmlFor="sg-check-2" className="font-normal">
                Aceita pets
              </Label>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox id="sg-check-3" checked="indeterminate" />
              <Label htmlFor="sg-check-3" className="font-normal">
                Algumas comodidades
              </Label>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox id="sg-check-4" disabled />
              <Label htmlFor="sg-check-4" className="font-normal">
                Indisponível
              </Label>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox id="sg-check-5" aria-invalid />
              <Label htmlFor="sg-check-5" className="font-normal">
                Com erro
              </Label>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-[0.85rem] font-semibold text-ink-muted">Escolha única</p>
            <RadioGroup value={stayType} onValueChange={setStayType} aria-label="Tipo de acomodação">
              <RadioChoice value="chale" label="Chalé" description="Para até 4 pessoas" />
              <RadioChoice value="suite" label="Suíte" description="Cama de casal e varanda" />
              <RadioChoice value="quarto" label="Quarto compartilhado" disabled />
            </RadioGroup>
          </div>
          <div className="flex flex-col gap-4">
            <p className="text-[0.85rem] font-semibold text-ink-muted">Interruptores</p>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="sg-switch-1" className="font-normal">
                Notificações push
              </Label>
              <Switch id="sg-switch-1" defaultChecked />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="sg-switch-2" className="font-normal">
                Newsletter
              </Label>
              <Switch id="sg-switch-2" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="sg-switch-3" className="font-normal">
                Desabilitado
              </Label>
              <Switch id="sg-switch-3" disabled />
            </div>
            <RatingInput label="Sua nota para a estadia" value={rating} onChange={setRating} />
          </div>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <FormAlert message="Não foi possível conectar. Tente novamente." />
          <FormAlert tone="success" message="Alterações salvas." />
        </div>
      </GuideSection>
    </>
  );
}
