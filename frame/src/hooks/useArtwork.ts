"use client";

import { useEffect, useState } from "react";
import type { AlbumPuzzle } from "@/data/puzzles";
import { placeholderFor, resolveArtwork, type Artwork } from "@/lib/artwork";

export interface ArtworkState {
  /** Ordered candidates: resolved cover first, generated sleeve last. Empty while looking up. */
  sources: string[];
  link?: string;
  pending: boolean;
}

export function useArtwork(p: AlbumPuzzle): ArtworkState {
  const [state, setState] = useState<{ id: string; art: Artwork | null } | null>(null);

  useEffect(() => {
    let alive = true;
    resolveArtwork(p).then((art) => alive && setState({ id: p.id, art }));
    return () => {
      alive = false;
    };
  }, [p]);

  if (state?.id !== p.id) return { sources: [], pending: true };
  return { sources: [...(state.art ? [state.art.url] : []), placeholderFor(p)], link: state.art?.link, pending: false };
}
