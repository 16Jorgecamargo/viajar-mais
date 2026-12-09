"use client";

import { Check } from "lucide-react";
import { DropdownMenu as MenuPrimitive } from "radix-ui";
import { forwardRef, type ComponentPropsWithoutRef, type ComponentRef } from "react";
import { cn } from "@/lib/cn";
import { popoverSurface } from "./popover";

export const DropdownMenu = MenuPrimitive.Root;
export const DropdownMenuTrigger = MenuPrimitive.Trigger;
export const DropdownMenuGroup = MenuPrimitive.Group;
export const DropdownMenuRadioGroup = MenuPrimitive.RadioGroup;

export const DropdownMenuContent = forwardRef<ComponentRef<typeof MenuPrimitive.Content>, ComponentPropsWithoutRef<typeof MenuPrimitive.Content>>(
  function DropdownMenuContent({ className, sideOffset = 8, align = "end", ...props }, ref) {
    return (
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content ref={ref} sideOffset={sideOffset} align={align} className={cn(popoverSurface, "min-w-56 p-1.5", className)} {...props} />
      </MenuPrimitive.Portal>
    );
  },
);

const itemBase =
  "relative flex min-h-10 cursor-pointer select-none items-center gap-2.5 rounded-[0.7rem] px-3 py-2 text-base text-ink outline-none transition-colors data-[disabled]:pointer-events-none data-[highlighted]:bg-cream-300 data-[disabled]:opacity-50 [&_svg]:size-[1.1rem] [&_svg]:shrink-0 [&_svg]:text-ink-muted";

interface DropdownMenuItemProps extends ComponentPropsWithoutRef<typeof MenuPrimitive.Item> {
  tone?: "default" | "danger";
}

export const DropdownMenuItem = forwardRef<ComponentRef<typeof MenuPrimitive.Item>, DropdownMenuItemProps>(function DropdownMenuItem(
  { className, tone = "default", ...props },
  ref,
) {
  return (
    <MenuPrimitive.Item
      ref={ref}
      className={cn(itemBase, tone === "danger" && "text-danger-600 data-[highlighted]:bg-danger-100 [&_svg]:text-danger-600", className)}
      {...props}
    />
  );
});

export const DropdownMenuCheckboxItem = forwardRef<
  ComponentRef<typeof MenuPrimitive.CheckboxItem>,
  ComponentPropsWithoutRef<typeof MenuPrimitive.CheckboxItem>
>(function DropdownMenuCheckboxItem({ className, children, ...props }, ref) {
  return (
    <MenuPrimitive.CheckboxItem ref={ref} className={cn(itemBase, "pl-9", className)} {...props}>
      <span className="absolute left-3 flex size-4 items-center justify-center">
        <MenuPrimitive.ItemIndicator>
          <Check aria-hidden="true" strokeWidth={3} className="!text-moss-700" />
        </MenuPrimitive.ItemIndicator>
      </span>
      {children}
    </MenuPrimitive.CheckboxItem>
  );
});

export const DropdownMenuRadioItem = forwardRef<ComponentRef<typeof MenuPrimitive.RadioItem>, ComponentPropsWithoutRef<typeof MenuPrimitive.RadioItem>>(
  function DropdownMenuRadioItem({ className, children, ...props }, ref) {
    return (
      <MenuPrimitive.RadioItem ref={ref} className={cn(itemBase, "pl-9", className)} {...props}>
        <span className="absolute left-3.5 flex size-2.5 items-center justify-center">
          <MenuPrimitive.ItemIndicator>
            <span className="block size-2.5 rounded-full bg-terracotta-600" />
          </MenuPrimitive.ItemIndicator>
        </span>
        {children}
      </MenuPrimitive.RadioItem>
    );
  },
);

export const DropdownMenuLabel = forwardRef<ComponentRef<typeof MenuPrimitive.Label>, ComponentPropsWithoutRef<typeof MenuPrimitive.Label>>(
  function DropdownMenuLabel({ className, ...props }, ref) {
    return <MenuPrimitive.Label ref={ref} className={cn("px-3 pb-1 pt-2 text-sm font-semibold text-ink-muted", className)} {...props} />;
  },
);

export const DropdownMenuSeparator = forwardRef<ComponentRef<typeof MenuPrimitive.Separator>, ComponentPropsWithoutRef<typeof MenuPrimitive.Separator>>(
  function DropdownMenuSeparator({ className, ...props }, ref) {
    return <MenuPrimitive.Separator ref={ref} className={cn("mx-2 my-1.5 h-px bg-cream-500", className)} {...props} />;
  },
);
