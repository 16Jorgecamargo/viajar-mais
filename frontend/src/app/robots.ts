import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/server-api";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/conta", "/parceiro", "/admin", "/reservar", "/entrar", "/cadastro", "/recuperar-senha", "/redefinir-senha", "/newsletter", "/api", "/styleguide"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
