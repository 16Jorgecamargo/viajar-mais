import Link from "next/link";
import type { AnchorHTMLAttributes } from "react";
import { isDocumentRoute } from "@/lib/navigation";

interface LinkOrAnchorProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
}

export function LinkOrAnchor({ href, children, ...props }: LinkOrAnchorProps) {
  if (isDocumentRoute(href)) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} {...props}>
      {children}
    </Link>
  );
}
