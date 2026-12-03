import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Save } from 'lucide-react';
import { api } from '../../api/client';
import { Modal } from '../../components/Modal';
import { Alert, Button, Field, Input, Muted, Stack } from '../../components/ui';
import { t } from '../../i18n';
import { DEFAULT_COLORS, type ColorKey, type ThemeColors } from '../../theme/theme';
import { cleanColors, mergeColors, THEME_QUERY_KEY, useThemePreview, type ColorOverrides } from '../../theme/ThemeColorsProvider';
import { diffFromDefault, invalidColors, ThemeEditor } from './ThemeEditor';

export interface ThemePreset {
  id: string;
  name: string;
  colors: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export const THEME_PRESETS_KEY = ['admin', 'theme-presets'] as const;

/** Barra in fondo alla modale: resta visibile mentre si scorrono i colori. */
const Footer = styled.div`
  position: sticky;
  bottom: -22px;
  margin: 18px -22px -22px;
  padding: 14px 22px 18px;
  background: ${({ theme }) => theme.colors.surface};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

/**
 * Modale del Superadmin con tutti i colori del sito. Le modifiche si vedono subito in anteprima
 * (solo per chi modifica); si possono salvare come tema con un nome e/o mettere in uso sul sito.
 */
export function ThemeEditorModal({
  start,
  preset: initialPreset,
  onClose,
}: {
  /** Colori da cui partire (solo quelli diversi dal default). */
  start: ColorOverrides;
  /** Tema salvato che si sta modificando (assente = colori nuovi). */
  preset?: ThemePreset;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const setPreview = useThemePreview((s) => s.setPreview);
  const [draft, setDraft] = useState<ThemeColors>(() => mergeColors(cleanColors(start)));
  const [preset, setPreset] = useState<ThemePreset | undefined>(initialPreset);
  const [name, setName] = useState(initialPreset?.name ?? '');
  const [notice, setNotice] = useState<string | null>(null);

  // Anteprima immediata su tutto il sito, solo per chi modifica.
  useEffect(() => setPreview(cleanColors(draft)), [draft, setPreview]);
  useEffect(() => () => setPreview(null), [setPreview]);

  const invalid = invalidColors(draft);
  const trimmed = name.trim();
  const colors = () => diffFromDefault(draft);

  const savedPreset = (p: ThemePreset, message: string) => {
    setPreset(p);
    setName(p.name);
    setNotice(message);
    void qc.invalidateQueries({ queryKey: THEME_PRESETS_KEY });
  };
  const create = useMutation({
    mutationFn: () => api<{ preset: ThemePreset }>('/admin/settings/theme/presets', { method: 'POST', body: { name: trimmed, colors: colors() } }),
    onSuccess: (r) => savedPreset(r.preset, t('admin.themeColors.temaSalvato', { name: r.preset.name })),
  });
  const update = useMutation({
    mutationFn: () => api<{ preset: ThemePreset }>(`/admin/settings/theme/presets/${preset!.id}`, { method: 'PATCH', body: { name: trimmed, colors: colors() } }),
    onSuccess: (r) => savedPreset(r.preset, t('admin.themeColors.temaAggiornato', { name: r.preset.name })),
  });
  const apply = useMutation({
    mutationFn: () => api<{ colors: Record<string, string> }>('/admin/settings/theme', { method: 'PUT', body: { colors: colors() } }),
    onSuccess: (r) => {
      qc.setQueryData(THEME_QUERY_KEY, cleanColors(r.colors));
      setNotice(t('admin.themeColors.salvati'));
    },
  });
  const busy = create.isPending || update.isPending || apply.isPending;
  const error = create.error ?? update.error ?? apply.error;
  const clear = () => {
    setNotice(null);
    create.reset();
    update.reset();
    apply.reset();
  };

  const set = (k: ColorKey, v: string) => {
    clear();
    setDraft((d) => ({ ...d, [k]: v }));
  };

  return (
    <Modal title={preset ? t('admin.themeColors.modificaTema', { name: preset.name }) : t('admin.themeColors.personalizzaTitolo')} onClose={onClose} wide>
      <div data-testid="theme-editor">
        <Muted $size="0.88rem" style={{ marginBottom: 14 }}>{t('admin.themeColors.spiegazioneModale')}</Muted>
        <ThemeEditor colors={draft} onChange={set} />

        <Footer>
          {invalid.length > 0 && <Alert $tone="error">{t('admin.themeColors.coloriNonValidi', { n: invalid.length })}</Alert>}
          {error && <Alert $tone="error">{error.message}</Alert>}
          {notice && !error && <Alert $tone="success">{notice}</Alert>}

          <Stack $row $gap={10} $wrap $align="flex-end">
            <div style={{ flex: '1 1 240px' }}>
              <Field label={t('admin.themeColors.nomeTema')} hint={t('admin.themeColors.nomeTemaHint')}>
                <Input
                  data-testid="theme-name"
                  value={name}
                  maxLength={60}
                  placeholder={t('admin.themeColors.nomeTemaPlaceholder')}
                  onChange={(e) => {
                    clear();
                    setName(e.target.value);
                  }}
                />
              </Field>
            </div>
            {preset && (
              <Button data-testid="theme-update" disabled={!trimmed || invalid.length > 0 || busy} onClick={() => update.mutate()}>
                <Save size={16} aria-hidden /> {t('admin.themeColors.aggiornaTema')}
              </Button>
            )}
            <Button
              data-testid="theme-save-new"
              $variant={preset ? 'secondary' : 'primary'}
              disabled={!trimmed || invalid.length > 0 || busy}
              onClick={() => create.mutate()}
            >
              <Save size={16} aria-hidden /> {preset ? t('admin.themeColors.salvaComeNuovo') : t('admin.themeColors.salvaTema')}
            </Button>
          </Stack>

          <Stack $row $gap={10} $wrap $justify="space-between">
            <Stack $row $gap={10} $wrap>
              <Button data-testid="theme-apply-draft" $variant="secondary" disabled={invalid.length > 0 || busy} onClick={() => apply.mutate()}>
                {t('admin.themeColors.usaSulSito')}
              </Button>
              <Button $variant="ghost" disabled={busy} onClick={() => { clear(); setDraft({ ...DEFAULT_COLORS }); }}>
                <RotateCcw size={16} aria-hidden /> {t('admin.themeColors.riportaDefault')}
              </Button>
            </Stack>
            <Button data-testid="theme-close" $variant="secondary" onClick={onClose}>{t('admin.themeColors.chiudi')}</Button>
          </Stack>
        </Footer>
      </div>
    </Modal>
  );
}
