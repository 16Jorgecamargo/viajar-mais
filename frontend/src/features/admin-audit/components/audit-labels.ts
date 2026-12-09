export const auditEntityLabels: Record<string, string> = {
  user: "Usuário",
  partner_profile: "Parceria",
  accommodation: "Hospedagem",
  experience: "Experiência",
  destination: "Destino",
  region: "Região",
  category: "Categoria",
  amenity: "Comodidade",
  review_report: "Denúncia",
  article: "Artigo",
  promotion: "Promoção",
  coupon: "Cupom",
  benefit: "Benefício",
};

const verbLabels: Record<string, string> = {
  create: "Criou",
  update: "Editou",
  delete: "Excluiu",
  approve: "Aprovou",
  reject: "Recusou",
  suspend: "Suspendeu",
  reinstate: "Reativou",
  publish: "Publicou",
  unpublish: "Despublicou",
  feature: "Alterou destaque de",
  deactivate: "Desativou",
  resolve: "Resolveu",
  status_change: "Alterou a situação de",
  roles_update: "Alterou os papéis de",
  photo_add: "Adicionou foto em",
  photo_reorder: "Reordenou fotos de",
  photo_remove: "Removeu foto de",
  point_add: "Adicionou ponto de interesse em",
  point_update: "Editou ponto de interesse de",
  point_remove: "Removeu ponto de interesse de",
};

export function describeAuditAction(action: string, entity: string): string {
  const verb = action.includes(".") ? action.slice(action.indexOf(".") + 1) : action;
  const verbLabel = verbLabels[verb];
  const entityLabel = auditEntityLabels[entity] ?? entity;
  return verbLabel ? `${verbLabel} ${entityLabel.toLowerCase()}` : action;
}
