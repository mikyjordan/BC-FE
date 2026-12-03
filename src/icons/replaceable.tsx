import { forwardRef, useEffect, type ComponentType } from 'react';
import type { LucideIcon, LucideProps } from 'lucide-react';
import { create } from 'zustand';

type LucideModule = typeof import('lucide-react');

/**
 * Grafica personalizzata dal Superadmin, condivisa da tutto il sito:
 *  - images: URL delle immagini caricate (logo, moneta, favicon, icona dell'app);
 *  - icons: icone sostituite { NomeDefault: NuovoNome };
 *  - previewIcons: sostituzioni in prova nella modale (le vede solo chi modifica);
 *  - lib: tutta la libreria di icone, caricata solo quando serve.
 */
export const useBranding = create<{
  images: Record<string, string>;
  icons: Record<string, string>;
  previewIcons: Record<string, string> | null;
  lib: LucideModule | null;
  set: (p: Partial<{ images: Record<string, string>; icons: Record<string, string>; previewIcons: Record<string, string> | null }>) => void;
}>((set) => ({
  images: {},
  icons: {},
  previewIcons: null,
  lib: null,
  set: (p) => set(p),
}));

let loading: Promise<LucideModule> | null = null;
/** Carica tutte le icone (un file a parte, scaricato solo se c'è un'icona sostituita o si apre l'editor). */
export function loadIconLibrary(): Promise<LucideModule> {
  loading ??= import(/* webpackChunkName: "icone-tutte" */ 'lucide-react').then((lib) => {
    useBranding.setState({ lib });
    return lib;
  });
  return loading;
}

/** "piggy-bank", "piggy bank" o "PiggyBank" → "PiggyBank" (nome dell'icona come nel codice). */
export function toIconName(input: string): string {
  const s = input.trim();
  if (!/[-_\s]/.test(s)) return s.charAt(0).toUpperCase() + s.slice(1);
  return s
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join('');
}

/** Componente dell'icona con quel nome, oppure null se il nome non esiste. */
export function resolveIcon(lib: LucideModule, name: string): LucideIcon | null {
  if (!/^[A-Z][A-Za-z0-9]{0,59}$/.test(name) || name === 'Icon') return null;
  const found = (lib.icons as Record<string, LucideIcon>)[name] ?? (lib as unknown as Record<string, unknown>)[name];
  return found && typeof found === 'object' && '$$typeof' in found ? (found as LucideIcon) : null;
}

/**
 * Icona sostituibile: mostra quella di default finché il Superadmin non indica un altro nome.
 * Stesse props delle icone lucide (size, color, strokeWidth, aria-*...).
 */
export function replaceable(name: string, Default: LucideIcon): LucideIcon {
  const Replaceable = forwardRef<SVGSVGElement, LucideProps>((props, ref) => {
    const target = useBranding((s) => (s.previewIcons ?? s.icons)[name]);
    const lib = useBranding((s) => s.lib);
    useEffect(() => {
      if (target && !lib) void loadIconLibrary();
    }, [target, lib]);
    const Chosen: ComponentType<LucideProps & { ref?: unknown }> = (target && lib && resolveIcon(lib, target)) || Default;
    return <Chosen ref={ref} {...props} />;
  });
  Replaceable.displayName = name;
  return Replaceable as LucideIcon;
}
