import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gamenjoy — Diario de Videojuegos",
    short_name: "Gamenjoy",
    description:
      "Plataforma social tipo Letterboxd para videojuegos: sincroniza Steam, registra playthroughs y comparte reseñas sin spoilers.",
    start_url: "/es",
    display: "standalone",
    background_color: "#0b0f17",
    theme_color: "#10b981",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
