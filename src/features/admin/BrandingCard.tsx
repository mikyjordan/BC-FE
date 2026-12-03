import { useRef, useState, type ReactNode } from 'react';
import styled from 'styled-components';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { CoinIcon } from '../../components/brand/CoinIcon';
import { Logo } from '../../components/brand/Logo';
import { ConfirmModal } from '../../components/Modal';
import { Alert, Badge, Button, Card, Muted, Stack } from '../../components/ui';
import { t } from '../../i18n';
import { ImagePlus, Pencil, RotateCcw, Shield } from '../../icons';
import { useBranding } from '../../icons/replaceable';
import { BRANDING_QUERY_KEY, type Branding } from '../../theme/BrandingProvider';
import { IconsModal } from './IconsModal';

type Slot = 'logo' | 'logoCompact' | 'coin' | 'favicon' | 'appIcon';
const ANY_IMAGE = 'image/png,image/jpeg,image/webp';
const MAX_BYTES = 5 * 1024 * 1024;

/** Nome e suggerimento di ogni immagine (chiavi statiche dei testi). */
function slotText(slot: Slot): { title: string; hint: string } {
  switch (slot) {
    case 'logo': return { title: t('admin.branding.slot.logo'), hint: t('admin.branding.hint.logo') };
    case 'logoCompact': return { title: t('admin.branding.slot.logoCompact'), hint: t('admin.branding.hint.logoCompact') };
    case 'coin': return { title: t('admin.branding.slot.coin'), hint: t('admin.branding.hint.coin') };
    case 'favicon': return { title: t('admin.branding.slot.favicon'), hint: t('admin.branding.hint.favicon') };
    case 'appIcon': return { title: t('admin.branding.slot.appIcon'), hint: t('admin.branding.hint.appIcon') };
  }
}

const Tiles = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 12px;
`;

const Tile = styled.div`
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  h3 { font-size: 0.95rem; }
`;

/** Riquadro dell'anteprima: sfondo del marchio per i loghi (come nell'header), scacchiera per le icone. */
const Preview = styled.div<{ $brand?: boolean }>`
  height: 84px;
  border-radius: ${({ theme }) => theme.radii.sm};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px;
  overflow: hidden;
  background: ${({ theme, $brand }) =>
    $brand
      ? `linear-gradient(135deg, ${theme.colors.brand}, ${theme.colors.brandAccent})`
      : `repeating-conic-gradient(${theme.colors.border} 0 25%, ${theme.colors.surface} 0 50%) 0 0 / 14px 14px`};
  img { max-height: 100%; max-width: 100%; object-fit: contain; }
`;

/**
 * Superadmin: logo, moneta, favicon e icona dell'app caricati dal computer (al posto di quelli di
 * default) e icone vettoriali dell'interfaccia sostituite indicandone il nome.
 */
export function BrandingCard() {
  const qc = useQueryClient();
  const images = useBranding((s) => s.images);
  const icons = useBranding((s) => s.icons);
  const [confirm, setConfirm] = useState<Slot | null>(null);
  const [iconsOpen, setIconsOpen] = useState(false);
  const [message, setMessage] = useState<{ slot: Slot; tone: 'success' | 'error'; text: string } | null>(null);
  const inputs = useRef<Partial<Record<Slot, HTMLInputElement | null>>>({});

  const updated = (r: { images: Record<string, string> }) => qc.setQueryData<Branding>(BRANDING_QUERY_KEY, (old) => ({ icons: old?.icons ?? {}, images: r.images }));
  const upload = useMutation({
    mutationFn: ({ slot, file }: { slot: Slot; file: File }) =>
      api<{ images: Record<string, string> }>(`/admin/settings/branding/images/${slot}`, { method: 'PUT', rawBody: file, contentType: file.type }),
    onSuccess: (r, { slot }) => {
      updated(r);
      setMessage({ slot, tone: 'success', text: t('admin.branding.caricata') });
    },
    onError: (e, { slot }) => setMessage({ slot, tone: 'error', text: e.message }),
  });
  const reset = useMutation({
    mutationFn: (slot: Slot) => api<{ images: Record<string, string> }>(`/admin/settings/branding/images/${slot}`, { method: 'DELETE' }),
    onSuccess: (r, slot) => {
      updated(r);
      setConfirm(null);
      setMessage({ slot, tone: 'success', text: t('admin.branding.ripristinata') });
    },
  });

  const pick = (slot: Slot, file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_BYTES) return setMessage({ slot, tone: 'error', text: t('admin.branding.troppoGrande') });
    setMessage(null);
    upload.mutate({ slot, file });
  };

  const slots: Array<{ slot: Slot; accept: string; brand?: boolean; preview: ReactNode }> = [
    { slot: 'logo', accept: ANY_IMAGE, brand: true, preview: <Logo height={40} /> },
    { slot: 'logoCompact', accept: ANY_IMAGE, brand: true, preview: <Logo compact height={48} /> },
    { slot: 'coin', accept: ANY_IMAGE, preview: <CoinIcon size={56} /> },
    { slot: 'favicon', accept: ANY_IMAGE, preview: <img src={images.favicon ?? '/favicon.svg'} alt="" width={48} height={48} /> },
    { slot: 'appIcon', accept: 'image/png', preview: <img src={images.appIcon ?? '/pwa-192.png'} alt="" width={64} height={64} style={{ borderRadius: 14 }} /> },
  ];
  const nIcons = Object.keys(icons).length;

  return (
    <Card data-testid="branding">
      <Stack $row $gap={10} $align="center" $wrap style={{ marginBottom: 6 }}>
        <ImagePlus size={24} aria-hidden />
        <h2>{t('admin.branding.titolo')}</h2>
      </Stack>
      <Muted $size="0.88rem" style={{ marginBottom: 14 }}>{t('admin.branding.spiegazione')}</Muted>

      <Tiles>
        {slots.map(({ slot, accept, brand, preview }) => {
          const custom = !!images[slot];
          const busy = (upload.isPending && upload.variables?.slot === slot) || (reset.isPending && reset.variables === slot);
          return (
            <Tile key={slot} data-testid={`branding-${slot}`}>
              <Stack $row $gap={8} $align="center" $justify="space-between">
                <h3>{slotText(slot).title}</h3>
                <Badge $tone={custom ? 'blue' : 'neutral'}>{custom ? t('admin.branding.caricataBadge') : t('admin.branding.defaultBadge')}</Badge>
              </Stack>
              <Preview $brand={brand}>{preview}</Preview>
              <Muted $size="0.76rem">{slotText(slot).hint}</Muted>
              {message?.slot === slot && <Alert $tone={message.tone} role={message.tone === 'error' ? 'alert' : undefined}>{message.text}</Alert>}
              <input
                ref={(el) => { inputs.current[slot] = el; }}
                type="file"
                accept={accept}
                hidden
                data-testid={`branding-file-${slot}`}
                onChange={(e) => {
                  pick(slot, e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <Stack $row $gap={8} $wrap>
                <Button $size="sm" disabled={busy} onClick={() => inputs.current[slot]?.click()}>
                  <ImagePlus size={15} aria-hidden /> {busy ? t('components.modal.attendere') : t('admin.branding.carica')}
                </Button>
                <Button $size="sm" $variant="ghost" disabled={!custom || busy} onClick={() => { reset.reset(); setConfirm(slot); }}>
                  <RotateCcw size={15} aria-hidden /> {t('admin.branding.ripristina')}
                </Button>
              </Stack>
            </Tile>
          );
        })}
      </Tiles>

      <Stack $row $gap={12} $align="center" $wrap style={{ marginTop: 18 }}>
        <Shield size={20} aria-hidden />
        <div style={{ flex: '1 1 300px' }}>
          <h3 style={{ fontSize: '1rem' }}>{t('admin.branding.iconeTitolo')}</h3>
          <Muted $size="0.85rem">{nIcons ? t('admin.branding.iconeSostituite', { n: nIcons }) : t('admin.branding.iconeTutteDefault')}</Muted>
        </div>
        <Button data-testid="icons-open" onClick={() => setIconsOpen(true)}>
          <Pencil size={16} aria-hidden /> {t('admin.branding.cambiaIcone')}
        </Button>
      </Stack>

      {iconsOpen && <IconsModal onClose={() => setIconsOpen(false)} />}
      {confirm && (
        <ConfirmModal
          title={t('admin.branding.ripristinaTitolo', { name: slotText(confirm).title })}
          message={t('admin.branding.ripristinaMessaggio')}
          confirmLabel={t('admin.branding.ripristina')}
          danger
          pending={reset.isPending}
          error={reset.error?.message}
          onClose={() => setConfirm(null)}
          onConfirm={() => reset.mutate(confirm)}
        />
      )}
    </Card>
  );
}
