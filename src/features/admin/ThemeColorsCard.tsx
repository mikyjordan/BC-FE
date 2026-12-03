import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Palette, Pencil, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { ConfirmModal } from '../../components/Modal';
import { Alert, Badge, Button, Card, Field, Muted, Select, Spinner, Stack } from '../../components/ui';
import { t } from '../../i18n';
import { cleanColors, mergeColors, THEME_QUERY_KEY, useCustomColors, useThemePreview, type ColorOverrides } from '../../theme/ThemeColorsProvider';
import { sameColors, ThemeDots } from './ThemeEditor';
import { THEME_PRESETS_KEY, ThemeEditorModal, type ThemePreset } from './ThemeEditorModal';

export { colorGroups } from './ThemeEditor';

const DEFAULT = 'default';
const CUSTOM = 'custom';

/**
 * Superadmin: sceglie il tema del sito tra i temi salvati (o i colori di default), con anteprima
 * prima di applicarlo. "Personalizza colori" apre la modale con tutti i colori.
 */
export function ThemeColorsCard() {
  const qc = useQueryClient();
  const custom = useCustomColors();
  const presetsQ = useQuery({
    queryKey: THEME_PRESETS_KEY,
    queryFn: async () => (await api<{ presets: ThemePreset[] }>('/admin/settings/theme/presets')).presets,
  });
  const setPreview = useThemePreview((s) => s.setPreview);
  const [selected, setSelected] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ start: ColorOverrides; preset?: ThemePreset } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ThemePreset | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const current = custom.data ?? {};
  const presets = presetsQ.data ?? [];
  // Tema in uso: quello salvato con gli stessi colori, altrimenti default o "personalizzato".
  const activePreset = presets.find((p) => sameColors(cleanColors(p.colors), current));
  const isDefault = Object.keys(current).length === 0;
  const active = activePreset?.id ?? (isDefault ? DEFAULT : CUSTOM);
  const choice = selected ?? active;
  const choicePreset = presets.find((p) => p.id === choice);
  const choiceColors: ColorOverrides = choice === DEFAULT ? {} : choicePreset ? cleanColors(choicePreset.colors) : current;
  const previewing = choice !== active;

  // Anteprima del tema scelto (solo per chi lo sta guardando), finché non lo si applica.
  useEffect(() => {
    if (editor) return; // la modale gestisce la sua anteprima
    setPreview(previewing ? mergeColors(choiceColors) : null);
  }, [editor, previewing, choice, presetsQ.data, setPreview]);
  useEffect(() => () => setPreview(null), [setPreview]);

  const applied = (colors: Record<string, unknown>, message: string) => {
    qc.setQueryData(THEME_QUERY_KEY, cleanColors(colors));
    setSelected(null);
    setNotice(message);
  };
  const apply = useMutation({
    mutationFn: () =>
      choice === DEFAULT
        ? api<{ colors: Record<string, string> }>('/admin/settings/theme', { method: 'DELETE' })
        : api<{ colors: Record<string, string> }>(`/admin/settings/theme/presets/${choice}/apply`, { method: 'POST' }),
    onSuccess: (r) => applied(r.colors, choice === DEFAULT ? t('admin.themeColors.ripristinati') : t('admin.themeColors.temaInUso', { name: choicePreset?.name ?? '' })),
  });
  const remove = useMutation({
    mutationFn: (p: ThemePreset) => api<void>(`/admin/settings/theme/presets/${p.id}`, { method: 'DELETE' }),
    onSuccess: (_r, p) => {
      setConfirmDelete(null);
      setSelected(null);
      setNotice(t('admin.themeColors.temaEliminato', { name: p.name }));
      void qc.invalidateQueries({ queryKey: THEME_PRESETS_KEY });
    },
  });

  const badge = activePreset
    ? { tone: 'blue' as const, text: t('admin.themeColors.badgeTema', { name: activePreset.name }) }
    : isDefault
      ? { tone: 'neutral' as const, text: t('admin.themeColors.tuttiDefault') }
      : { tone: 'blue' as const, text: t('admin.themeColors.inUso', { n: Object.keys(current).length }) };

  return (
    <Card data-testid="theme-colors">
      <Stack $row $gap={10} $align="center" $wrap style={{ marginBottom: 6 }}>
        <Palette size={24} aria-hidden />
        <h2>{t('admin.themeColors.titolo')}</h2>
        <Badge $tone={badge.tone} data-testid="theme-active">{badge.text}</Badge>
      </Stack>
      <Muted $size="0.88rem" style={{ marginBottom: 14 }}>{t('admin.themeColors.spiegazione')}</Muted>

      {custom.isLoading || presetsQ.isLoading ? <Spinner /> : (
        <Stack $gap={14}>
          <Stack $row $gap={12} $align="flex-end" $wrap>
            <div style={{ flex: '1 1 280px', maxWidth: 460 }}>
              <Field label={t('admin.themeColors.temaDelSito')}>
                <Select
                  data-testid="theme-select"
                  value={choice}
                  onChange={(e) => {
                    setNotice(null);
                    apply.reset();
                    setSelected(e.target.value === active ? null : e.target.value);
                  }}
                >
                  <option value={DEFAULT}>{t('admin.themeColors.opzioneDefault')}</option>
                  {presets.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                  {active === CUSTOM && <option value={CUSTOM}>{t('admin.themeColors.opzionePersonalizzati')}</option>}
                </Select>
              </Field>
            </div>
            <div style={{ paddingBottom: 12 }}>
              <ThemeDots colors={choiceColors} />
            </div>
          </Stack>

          {presets.length === 0 && <Muted $size="0.85rem">{t('admin.themeColors.nessunTema')}</Muted>}
          {previewing && <Alert $tone="info">{t('admin.themeColors.anteprimaTema')}</Alert>}
          {(apply.error || presetsQ.error) && <Alert $tone="error">{(apply.error ?? presetsQ.error)!.message}</Alert>}
          {notice && !previewing && <Alert $tone="success">{notice}</Alert>}

          <Stack $row $gap={10} $wrap>
            {previewing && (
              <>
                <Button data-testid="theme-apply" disabled={apply.isPending} onClick={() => apply.mutate()}>
                  {t('admin.themeColors.usaQuestoTema')}
                </Button>
                <Button $variant="secondary" onClick={() => setSelected(null)}>{t('admin.themeColors.annulla')}</Button>
              </>
            )}
            <Button
              data-testid="theme-customize"
              $variant={previewing ? 'ghost' : 'primary'}
              onClick={() => {
                setNotice(null);
                setEditor({ start: choiceColors, preset: choicePreset });
              }}
            >
              <Pencil size={16} aria-hidden /> {choicePreset ? t('admin.themeColors.modificaColoriTema') : t('admin.themeColors.personalizza')}
            </Button>
            {choicePreset && (
              <Button data-testid="theme-delete" $variant="danger" onClick={() => { remove.reset(); setConfirmDelete(choicePreset); }}>
                <Trash2 size={16} aria-hidden /> {t('admin.themeColors.eliminaTema')}
              </Button>
            )}
          </Stack>
        </Stack>
      )}

      {editor && <ThemeEditorModal start={editor.start} preset={editor.preset} onClose={() => { setEditor(null); setSelected(null); }} />}

      {confirmDelete && (
        <ConfirmModal
          title={t('admin.themeColors.eliminaTitolo', { name: confirmDelete.name })}
          message={t('admin.themeColors.eliminaMessaggio')}
          confirmLabel={t('admin.themeColors.eliminaTema')}
          danger
          pending={remove.isPending}
          error={remove.error?.message}
          onClose={() => setConfirmDelete(null)}
          onConfirm={() => remove.mutate(confirmDelete)}
        />
      )}
    </Card>
  );
}
