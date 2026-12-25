"use client";

import { useEffect, useState } from "react";
import ChristmasExperience from "./christmas-experience";
import { christmas, type ChristmasConfig } from "@/lib/christmas";
import { personalizedChristmas, recipientPhotosFromQuery } from "@/lib/personalization";

export default function PersonalizedExperience() {
  const [config, setConfig] = useState<ChristmasConfig | null>(christmas);

  useEffect(() => {
    const path = window.location.pathname.replace(/^\/+|\/+$/g, "");
    const search = window.location.search;
    const recipientPhotos = recipientPhotosFromQuery(search);
    setConfig(!path || path === "index.html"
      ? { ...christmas, recipientPhotos, recipientPhoto: recipientPhotos[0] ?? null }
      : personalizedChristmas(path, search));
  }, []);

  if (!config) {
    return <main className="invalid-link">
      <h1>Ce lien de Noël est incomplet.</h1>
      <a href="/">Revenir au début</a>
    </main>;
  }

  return <ChristmasExperience key={config.senderName + "&" + config.recipientName} config={config} />;
}
