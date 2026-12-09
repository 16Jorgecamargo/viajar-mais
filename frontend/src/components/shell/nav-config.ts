import type { RoleCode } from "@viajar/contracts";
import {
  BedDouble,
  BookOpen,
  Building2,
  CalendarRange,
  ChartColumn,
  ClipboardList,
  Compass,
  CreditCard,
  Handshake,
  Heart,
  LayoutDashboard,
  Map as MapIcon,
  MapPinned,
  Megaphone,
  MessageSquareText,
  MountainSnow,
  Receipt,
  Route,
  ScrollText,
  ShieldCheck,
  Sprout,
  Star,
  Tags,
  Tent,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  roles?: readonly RoleCode[];
  badge?: "unreadNotifications";
}

export interface NavSection {
  id: string;
  label?: string;
  items: NavItem[];
}

export const publicNav: NavItem[] = [
  { href: "/explorar", label: "Explorar", icon: Compass },
  { href: "/destinos", label: "Destinos", icon: MapPinned },
  { href: "/hospedagens", label: "Hospedagens", icon: BedDouble },
  { href: "/experiencias", label: "Experiências", icon: Tent },
  { href: "/roteiros", label: "Roteiros", icon: Route },
  { href: "/blog", label: "Blog", icon: BookOpen },
];

export const partnerInviteItem: NavItem = { href: "/seja-parceiro", label: "Seja parceiro", icon: Handshake };

export const accountNav: NavSection[] = [
  {
    id: "trips",
    items: [
      { href: "/conta", label: "Visão geral", icon: LayoutDashboard, exact: true },
      { href: "/conta/reservas", label: "Reservas", icon: Ticket },
      { href: "/conta/roteiros", label: "Meus roteiros", icon: MapIcon },
      { href: "/conta/favoritos", label: "Favoritos", icon: Heart },
      { href: "/conta/avaliacoes", label: "Avaliações", icon: Star },
    ],
  },
  {
    id: "wallet",
    label: "Carteira",
    items: [
      { href: "/conta/pagamentos", label: "Pagamentos", icon: CreditCard },
      { href: "/conta/fidelidade", label: "Fidelidade", icon: Sprout },
    ],
  },
];

const partnerRoles: readonly RoleCode[] = ["lodging_owner", "experience_provider"];

export const partnerNav: NavSection[] = [
  {
    id: "overview",
    items: [{ href: "/parceiro", label: "Visão geral", icon: LayoutDashboard, exact: true }],
  },
  {
    id: "catalog",
    label: "Catálogo",
    items: [
      { href: "/parceiro/hospedagens", label: "Hospedagens", icon: Building2, roles: ["lodging_owner"] },
      { href: "/parceiro/disponibilidade", label: "Disponibilidade", icon: CalendarRange, roles: ["lodging_owner"] },
      { href: "/parceiro/experiencias", label: "Experiências", icon: MountainSnow, roles: ["experience_provider"] },
    ],
  },
  {
    id: "operation",
    label: "Operação",
    items: [
      { href: "/parceiro/reservas", label: "Reservas", icon: ClipboardList, roles: partnerRoles },
      { href: "/parceiro/avaliacoes", label: "Avaliações", icon: MessageSquareText, roles: partnerRoles },
      { href: "/parceiro/relatorios", label: "Relatórios", icon: ChartColumn, roles: partnerRoles },
    ],
  },
];

export const adminNav: NavSection[] = [
  {
    id: "overview",
    items: [{ href: "/admin", label: "Painel", icon: LayoutDashboard, exact: true }],
  },
  {
    id: "people",
    label: "Pessoas",
    items: [
      { href: "/admin/usuarios", label: "Usuários", icon: Users },
      { href: "/admin/parceiros", label: "Parceiros", icon: Handshake },
    ],
  },
  {
    id: "catalog",
    label: "Catálogo",
    items: [
      { href: "/admin/anuncios", label: "Anúncios", icon: ShieldCheck },
      { href: "/admin/destinos", label: "Destinos", icon: MapPinned },
      { href: "/admin/categorias", label: "Categorias", icon: Tags },
      { href: "/admin/avaliacoes", label: "Avaliações", icon: MessageSquareText },
      { href: "/admin/conteudo", label: "Conteúdo", icon: Megaphone },
    ],
  },
  {
    id: "operation",
    label: "Operação",
    items: [
      { href: "/admin/reservas", label: "Reservas", icon: Ticket },
      { href: "/admin/transacoes", label: "Transações", icon: Receipt },
      { href: "/admin/relatorios", label: "Relatórios", icon: ChartColumn },
      { href: "/admin/auditoria", label: "Auditoria", icon: ScrollText },
    ],
  },
];

export const menuPages: readonly string[] = [
  "/conta/notificacoes",
  "/conta/perfil",
  "/conta/configuracoes",
  "/parceiro/notificacoes",
  "/parceiro/perfil",
  "/admin/notificacoes",
];

export function isMenuPage(pathname: string): boolean {
  return menuPages.includes(pathname);
}

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function visibleSections(sections: NavSection[], roles: readonly string[] | undefined): NavSection[] {
  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.roles || !roles || item.roles.some((role) => roles.includes(role))),
    }))
    .filter((section) => section.items.length > 0);
}
