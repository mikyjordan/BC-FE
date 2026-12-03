import { useEffect, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { assetUrl } from '../api/origin';
import { useBranding } from '../icons/replaceable';

export interface Branding {
  images: Record<string, string>;
  icons: Record<string, string>;
}

export const BRANDING_QUERY_KEY = ['branding'] as const;
const CACHE_KEY = 'bc.branding';

function cached(): Branding | undefined {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Branding) : undefined;
  } catch {
    return undefined;
  }
}

/** Logo, moneta, favicon, icona dell'app e icone sostituite dal Superadmin (vuoto = grafica di default). */
export function useBrandingQuery() {
  return useQuery({
    queryKey: BRANDING_QUERY_KEY,
    queryFn: () => api<Branding>('/branding'),
    staleTime: 5 * 60_000,
    placeholderData: cached,
  });
}

/** Cambia l'href di un <link> nella <head> (ricordando quello di default per poterlo ripristinare). */
function setLink(rel: string, href: string | null, type?: string) {
  const el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) return;
  el.dataset.default ??= el.getAttribute('href') ?? '';
  el.dataset.defaultType ??= el.getAttribute('type') ?? '';
  el.href = href ?? el.dataset.default;
  const ty = href ? type : el.dataset.defaultType;
  if (ty) el.setAttribute('type', ty);
  else el.removeAttribute('type');
}

const imageType = (url: string) => (url.endsWith('.png') ? 'image/png' : url.endsWith('.webp') ? 'image/webp' : 'image/jpeg');

/**
 * Manifest della PWA con l'icona caricata dal Superadmin: generato al volo (indirizzi assoluti),
 * così "Aggiungi a schermata Home" / "Installa app" usano la nuova icona.
 */
let manifestBlob: string | null = null;
async function setManifestIcon(icon: string | null) {
  const el = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (!el) return;
  el.dataset.default ??= el.getAttribute('href') ?? '/manifest.webmanifest';
  if (manifestBlob) URL.revokeObjectURL(manifestBlob);
  manifestBlob = null;
  if (!icon) {
    el.href = el.dataset.default;
    return;
  }
  try {
    const base = await (await fetch(el.dataset.default)).json();
    const size = await new Promise<number>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(Math.min(img.naturalWidth, img.naturalHeight) || 512);
      img.onerror = () => resolve(512);
      img.src = icon;
    });
    const abs = (u: string) => new URL(u, location.origin).href;
    const manifest = {
      ...base,
      id: abs(base.id ?? '/'),
      start_url: abs(base.start_url ?? '/'),
      scope: abs(base.scope ?? '/'),
      icons: [{ src: icon, sizes: `${size}x${size}`, type: 'image/png', purpose: 'any' }],
    };
    manifestBlob = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
    el.href = manifestBlob;
  } catch {
    el.href = el.dataset.default;
  }
}

/** Applica a tutto il sito la grafica personalizzata dal Superadmin. */
export function BrandingProvider({ children }: { children: ReactNode }) {
  const data = useBrandingQuery().data;
  const set = useBranding((s) => s.set);

  useEffect(() => {
    if (!data) return;
    const images = Object.fromEntries(Object.entries(data.images ?? {}).map(([k, v]) => [k, assetUrl(v) ?? v]));
    set({ images, icons: data.icons ?? {} });
    setLink('icon', images.favicon ?? null, images.favicon ? imageType(images.favicon) : undefined);
    setLink('apple-touch-icon', images.appIcon ?? null);
    void setManifestIcon(images.appIcon ?? null);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {
      /* archiviazione non disponibile: si ricarica dal server */
    }
  }, [data, set]);

  return <>{children}</>;
}
