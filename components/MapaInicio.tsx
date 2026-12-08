"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { MapaMundo } from "@/components/MapaMundo";

/** Home-page map: navigates to the country on click/Enter. */
export function MapaInicio({ conteo }: { conteo: Record<string, number> }) {
  const router = useRouter();
  const ir = useCallback((code: string) => router.push(`/pais/${code}`), [router]);
  return <MapaMundo onPais={ir} conteo={conteo} />;
}
