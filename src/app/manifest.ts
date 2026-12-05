import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Error 404 · CRM",
    short_name: "Error 404",
    description:
      "CRM de Error 404: el trabajo de hoy, prospección, oportunidades, clientes, proyectos y el chat de cada equipo.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f4f6",
    theme_color: "#ffffff",
  };
}
