"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { roleCodes, updateUserRolesSchema, type AdminUser, type RoleCode, type UpdateUserRolesInput } from "@viajar/contracts";
import { useEffect, useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { roleLabels } from "@/components/admin/admin-labels";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError, FormAlert } from "@/components/ui/form-field";
import { applyApiError } from "@/lib/form-errors";
import { useUpdateUserRolesMutation } from "../hooks";

const roleHints: Record<RoleCode, string> = {
  tourist: "Reserva, favorita e avalia.",
  lodging_owner: "Exige parceria de hospedagem aprovada.",
  experience_provider: "Exige parceria de experiências aprovada.",
  admin: "Acesso total ao painel administrativo.",
};

function roleLockReason(role: RoleCode, user: AdminUser, isSelf: boolean): string | null {
  if (role === "admin" && isSelf) return "Você não pode remover o seu próprio acesso de administrador.";
  if (role === "lodging_owner" && !(user.partner?.status === "approved" && user.partner.kind === "lodging")) return "Disponível só com parceria de hospedagem aprovada.";
  if (role === "experience_provider" && !(user.partner?.status === "approved" && user.partner.kind === "experience")) return "Disponível só com parceria de experiências aprovada.";
  return null;
}

interface EditRolesDialogProps {
  user: AdminUser | null;
  isSelf: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditRolesDialog({ user, isSelf, onOpenChange }: EditRolesDialogProps) {
  const mutation = useUpdateUserRolesMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const errorId = useId();
  const baseId = useId();
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<UpdateUserRolesInput>({ resolver: zodResolver(updateUserRolesSchema), defaultValues: { roles: [] } });

  const [loadedUser, setLoadedUser] = useState<AdminUser | null>(null);
  if (loadedUser !== user) {
    setLoadedUser(user);
    setFormError(null);
  }

  useEffect(() => {
    if (user) reset({ roles: user.roles });
  }, [user, reset]);

  const close = (open: boolean) => {
    if (mutation.isPending) return;
    onOpenChange(open);
  };

  const onSubmit = handleSubmit((values) => {
    if (!user) return;
    setFormError(null);
    mutation.mutate(
      { id: user.id, input: values },
      {
        onSuccess: (updated) => {
          toast.success(`Papéis de ${updated.name} atualizados.`);
          onOpenChange(false);
        },
        onError: (error) => setFormError(applyApiError(error, setError, ["roles"])),
      },
    );
  });

  return (
    <Dialog open={user !== null} onOpenChange={close}>
      <DialogContent>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Editar papéis</DialogTitle>
            <DialogDescription>{user ? `Defina o que ${user.name} pode fazer na plataforma. A mudança vale no próximo acesso.` : null}</DialogDescription>
          </DialogHeader>
          <FormAlert message={formError} />
          {user ? (
            <Controller
              control={control}
              name="roles"
              render={({ field }) => (
                <fieldset className="flex flex-col gap-2" aria-describedby={errors.roles ? errorId : undefined}>
                  <legend className="mb-2 text-[0.95rem] font-semibold text-forest-900">Papéis</legend>
                  {roleCodes.map((role) => {
                    const checked = field.value.includes(role);
                    const lock = roleLockReason(role, user, isSelf);
                    const disabled = Boolean(lock) && !(checked && role !== "admin");
                    const id = `${baseId}-${role}`;
                    return (
                      <label
                        key={role}
                        htmlFor={id}
                        className="flex cursor-pointer items-start gap-3 rounded-field border border-cream-500/80 bg-cream-50 px-4 py-3 has-[button:disabled]:cursor-not-allowed has-[button:disabled]:opacity-70"
                      >
                        <Checkbox
                          id={id}
                          checked={checked}
                          disabled={disabled}
                          onCheckedChange={(next) => field.onChange(next === true ? [...field.value, role] : field.value.filter((value) => value !== role))}
                          className="mt-0.5"
                        />
                        <span className="flex flex-col">
                          <span className="font-semibold text-forest-900">{roleLabels[role]}</span>
                          <span className="text-[0.9rem] text-ink-muted">{lock && disabled ? lock : roleHints[role]}</span>
                        </span>
                      </label>
                    );
                  })}
                  <FieldError id={errorId} message={errors.roles?.message ?? errors.roles?.root?.message} />
                </fieldset>
              )}
            />
          ) : null}
          <DialogFooter>
            <Button variant="ghost" onClick={() => close(false)} disabled={mutation.isPending}>
              Cancelar
            </Button>
            <Button type="submit" variant="secondary" loading={mutation.isPending} loadingText="Salvando…" disabled={!isDirty}>
              Salvar papéis
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
