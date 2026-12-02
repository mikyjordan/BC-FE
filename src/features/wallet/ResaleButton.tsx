import { useState } from 'react';
import { Repeat } from 'lucide-react';
import { useSell } from '../../api/hooks';
import type { Holding } from '../../api/types';
import { ConfirmModal } from '../../components/Modal';
import { Alert, Bc, Button, Muted, Stack } from '../../components/ui';
import { formatBc, formatDateTime } from '../../components/format';
import { t } from '../../i18n';

/**
 * "Rivendi": finché il titolo è acquistabile (film: fino alle 23:59 del giorno prima dell'uscita)
 * torna quanto speso meno la tassa di rivendita. Il calcolo arriva dal server (h.resale).
 */
export function ResaleButton({ h, title, onSold }: { h: Holding; title: string; onSold?: (message: string) => void }) {
  const sell = useSell();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const q = h.resale;
  if (done) return <Alert $tone="success" data-testid="resale-done">{done}</Alert>;
  if (h.status !== 'OPEN' || !q?.allowed) return null;

  return (
    <Stack $gap={4}>
      <Button $variant="secondary" $block data-testid="resale-open" onClick={() => { sell.reset(); setConfirm(true); }}>
        <Repeat size={15} aria-hidden /> {t('wallet.resale.rivendiPer', { net: formatBc(q.net) })}
      </Button>
      {q.closesAt && <Muted $size="0.72rem" style={{ textAlign: 'center' }}>{t('wallet.resale.finoAl', { date: formatDateTime(q.closesAt), percent: q.feePercent })}</Muted>}
      {confirm && (
        <ConfirmModal
          title={t('wallet.resale.titolo', { title })}
          message={
            <Stack $gap={8} data-testid="resale-confirm">
              <Stack $row $justify="space-between"><span>{t('wallet.resale.speso')}</span><Bc value={h.totalInvested} size={14} /></Stack>
              <Stack $row $justify="space-between"><span>{t('wallet.resale.tassa', { percent: q.feePercent })}</span><Bc value={-q.fee} size={14} /></Stack>
              <Stack $row $justify="space-between"><strong>{t('wallet.resale.ricevi')}</strong><Bc value={q.net} size={15} /></Stack>
              <Muted $size="0.82rem">{t('wallet.resale.nota')}</Muted>
            </Stack>
          }
          confirmLabel={t('wallet.resale.rivendiPer', { net: formatBc(q.net) })}
          pending={sell.isPending}
          error={sell.error?.message}
          onClose={() => setConfirm(false)}
          onConfirm={() =>
            sell.mutate(h.id, {
              onSuccess: (r) => {
                setConfirm(false);
                const message = t('wallet.resale.fatto', { amount: formatBc(r.amount), balance: formatBc(r.balanceAfter) });
                // Il pannello che contiene il pulsante sparisce (la partecipazione è rivenduta):
                // se c'è, il messaggio lo mostra chi sta sopra.
                if (onSold) onSold(message);
                else setDone(message);
              },
            })
          }
        />
      )}
    </Stack>
  );
}
