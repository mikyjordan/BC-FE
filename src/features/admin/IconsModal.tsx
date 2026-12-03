import { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { Modal } from '../../components/Modal';
import { Alert, Button, FieldError, Input, Muted, Spinner, Stack } from '../../components/ui';
import { t } from '../../i18n';
import { ICON_NAMES, RotateCcw, Search } from '../../icons';
import { loadIconLibrary, resolveIcon, toIconName, useBranding } from '../../icons/replaceable';
import { BRANDING_QUERY_KEY, type Branding } from '../../theme/BrandingProvider';

/** Elenco ufficiale delle icone utilizzabili (nomi da copiare). */
export const ICONS_SITE = 'https://lucide.dev/icons/';

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 10px 16px;
`;

const Row = styled.div<{ $changed: boolean }>`
  display: grid;
  grid-template-columns: 36px 1fr 36px auto;
  gap: 8px;
  align-items: center;
  padding: 8px 10px;
  border-radius: ${({ theme }) => theme.radii.md};
  border: 1px solid ${({ theme, $changed }) => ($changed ? theme.colors.primary : theme.colors.border)};
  background: ${({ theme }) => theme.colors.bgElevated};
  .name { font-size: 0.8rem; font-weight: 700; font-family: ${({ theme }) => theme.fonts.mono}; }
`;

const Box = styled.span`
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.surfaceAlt};
  color: ${({ theme }) => theme.colors.text};
`;

const Small = styled(Input)`
  padding: 5px 8px;
  margin-top: 4px;
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: 0.8rem;
`;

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
 * Superadmin: sostituisce le icone vettoriali del sito scrivendo il nome di un'altra icona
 * (es. Wallet → PiggyBank). Anteprima immediata su tutto il sito, solo per chi modifica.
 */
export function IconsModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const saved = useBranding((s) => s.icons);
  const lib = useBranding((s) => s.lib);
  const setStore = useBranding((s) => s.set);
  const [draft, setDraft] = useState<Record<string, string>>(() => ({ ...saved }));
  const [filter, setFilter] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void loadIconLibrary();
  }, []);

  // Nome normalizzato e componente per ogni icona sostituita nella bozza.
  const entries = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(draft)
          .filter(([, v]) => v.trim())
          .map(([k, v]) => {
            const name = toIconName(v);
            return [k, { name, Icon: lib ? resolveIcon(lib, name) : null }];
          }),
      ),
    [draft, lib],
  );
  const invalid = lib ? Object.values(entries).filter((e) => !e.Icon).length : 0;
  const result = Object.fromEntries(Object.entries(entries).map(([k, e]) => [k, e.name]));
  const changed = JSON.stringify(Object.entries(result).sort()) !== JSON.stringify(Object.entries(saved).sort());

  // Anteprima su tutto il sito delle sole sostituzioni valide.
  useEffect(() => {
    setStore({ previewIcons: Object.fromEntries(Object.entries(entries).filter(([, e]) => e.Icon).map(([k, e]) => [k, e.name])) });
  }, [entries, setStore]);
  useEffect(() => () => setStore({ previewIcons: null }), [setStore]);

  const save = useMutation({
    mutationFn: () => api<{ icons: Record<string, string> }>('/admin/settings/branding/icons', { method: 'PUT', body: { icons: result } }),
    onSuccess: (r) => {
      qc.setQueryData<Branding>(BRANDING_QUERY_KEY, (old) => ({ images: old?.images ?? {}, icons: r.icons }));
      setStore({ icons: r.icons });
      setNotice(t('admin.branding.iconeSalvate'));
    },
  });

  const set = (k: string, v: string) => {
    setNotice(null);
    save.reset();
    setDraft((d) => ({ ...d, [k]: v }));
  };
  const q = filter.trim().toLowerCase();
  const names = ICON_NAMES.filter((n) => !q || n.toLowerCase().includes(q) || (result[n] ?? '').toLowerCase().includes(q));

  return (
    <Modal title={t('admin.branding.iconeTitolo')} onClose={onClose} wide>
      <div data-testid="icons-editor">
        <Muted $size="0.88rem" style={{ marginBottom: 12 }}>
          {t('admin.branding.iconeSpiegazione')}{' '}
          <a href={ICONS_SITE} target="_blank" rel="noreferrer noopener">{t('admin.branding.elencoIcone')}</a>
        </Muted>
        <div style={{ position: 'relative', marginBottom: 14, maxWidth: 360 }}>
          <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t('admin.branding.cerca')} aria-label={t('admin.branding.cerca')} style={{ paddingLeft: 34 }} />
          <Search size={16} aria-hidden style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', opacity: 0.6 }} />
        </div>

        {!lib ? <Spinner /> : (
          <Grid>
            {names.map((n) => {
              const Default = resolveIcon(lib, n);
              const value = draft[n] ?? '';
              const e = entries[n];
              const New = e?.Icon;
              return (
                <Row key={n} $changed={!!e} data-testid={`icon-row-${n}`}>
                  <Box title={n}>{Default && <Default size={20} aria-hidden />}</Box>
                  <div style={{ minWidth: 0 }}>
                    <div className="name">{n}</div>
                    <Small
                      data-testid={`icon-${n}`}
                      value={value}
                      placeholder={t('admin.branding.nuovaIcona')}
                      aria-label={t('admin.branding.sostituisci', { name: n })}
                      aria-invalid={!!e && !New}
                      onChange={(ev) => set(n, ev.target.value)}
                    />
                    {e && !New && <FieldError>{t('admin.branding.iconaInesistente', { name: e.name })}</FieldError>}
                  </div>
                  <Box title={e?.name}>{New && <New size={20} aria-hidden />}</Box>
                  <Button $variant="ghost" $size="sm" disabled={!value} aria-label={t('admin.branding.ripristinaIcona', { name: n })} title={t('admin.branding.ripristinaIcona', { name: n })} onClick={() => set(n, '')}>
                    <RotateCcw size={15} aria-hidden />
                  </Button>
                </Row>
              );
            })}
          </Grid>
        )}

        <Footer>
          {invalid > 0 && <Alert $tone="error">{t('admin.branding.iconeNonValide', { n: invalid })}</Alert>}
          {save.error && <Alert $tone="error">{save.error.message}</Alert>}
          {notice && !changed && <Alert $tone="success">{notice}</Alert>}
          {changed && !invalid && <Alert $tone="info">{t('admin.branding.iconeAnteprima')}</Alert>}
          <Stack $row $gap={10} $wrap $justify="space-between">
            <Stack $row $gap={10} $wrap>
              <Button data-testid="icons-save" disabled={!changed || invalid > 0 || save.isPending} onClick={() => save.mutate()}>
                {t('admin.branding.salvaIcone')}
              </Button>
              <Button $variant="ghost" disabled={Object.keys(result).length === 0} onClick={() => { setNotice(null); setDraft({}); }}>
                <RotateCcw size={16} aria-hidden /> {t('admin.branding.iconeDefault')}
              </Button>
            </Stack>
            <Button data-testid="icons-close" $variant="secondary" onClick={onClose}>{t('admin.themeColors.chiudi')}</Button>
          </Stack>
        </Footer>
      </div>
    </Modal>
  );
}
