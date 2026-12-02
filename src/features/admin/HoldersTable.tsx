import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { api } from '../../api/client';
import type { AdminHolding, AdminHoldingsPage } from '../../api/types';
import { Alert, Badge, Bc, Gain, Muted, Pagination, Spinner, Tab, Table, TableScroll, Tabs } from '../../components/ui';
import { formatBc, formatDate } from '../../components/format';
import { t } from '../../i18n';

type Status = AdminHolding['status'];
type Source = { kind: 'movies' | 'tv-series'; contentId: string } | { userId: string };

const TONE: Record<Status, 'blue' | 'green' | 'neutral' | 'amber'> = { OPEN: 'blue', REDEEMED: 'green', REFUNDED: 'neutral', SOLD: 'amber' };
const statusLabel = (s: Status) =>
  ({ OPEN: t('admin.holders.statoOpen'), REDEEMED: t('admin.holders.statoRedeemed'), REFUNDED: t('admin.holders.statoRefunded'), SOLD: t('admin.holders.statoSold') })[s];

/** Cosa è successo alla partecipazione, con date e importi veri. */
function outcome(h: AdminHolding) {
  switch (h.status) {
    case 'REDEEMED':
      return (h.redeemedBy === 'AUTO' ? t('admin.holders.esitoRiscattoAuto', { date: formatDate(h.redeemedAt), amount: formatBc(h.redeemedAmount ?? 0) }) : t('admin.holders.esitoRiscatto', { date: formatDate(h.redeemedAt), amount: formatBc(h.redeemedAmount ?? 0) }));
    case 'REFUNDED':
      return t('admin.holders.esitoRimborso', { date: formatDate(h.refundedAt), amount: formatBc(h.refundedAmount ?? 0) });
    case 'SOLD':
      return t('admin.holders.esitoRivendita', { date: formatDate(h.soldAt), amount: formatBc(h.resaleAmount ?? 0), fee: formatBc(h.resaleFee ?? 0) });
    default:
      return h.contentType === 'MOVIE' ? (h.currentGross !== null ? t('admin.holders.esitoIncasso', { amount: formatBc(h.currentGross) }) : t('admin.holders.esitoSenzaIncasso')) : null;
  }
}

/**
 * Tabella delle partecipazioni per l'area admin.
 * Con un titolo: chi l'ha acquistato. Con un utente: cosa ha acquistato. Filtro per stato e pagine.
 */
export function HoldersTable({ source }: { source: Source }) {
  const [status, setStatus] = useState<Status | undefined>();
  const [page, setPage] = useState(1);
  const byUser = 'userId' in source;
  const path = byUser ? `/admin/users/${source.userId}/holdings` : `/admin/${source.kind}/${source.contentId}/holders`;
  const q = useQuery({
    queryKey: ['admin', 'holders', path, status, page],
    queryFn: () => api<AdminHoldingsPage>(path, { query: { status, page, pageSize: 50 } }),
    placeholderData: keepPreviousData,
  });
  const d = q.data;
  const c = d?.summary.counts;
  const pick = (s?: Status) => { setStatus(s); setPage(1); };

  if (q.isLoading) return <Spinner />;
  if (q.error) return <Alert $tone="error">{q.error.message}</Alert>;
  if (!d || !c) return null;

  return (
    <div data-testid="holders-table">
      <Tabs style={{ marginBottom: 10 }}>
        <Tab $active={!status} onClick={() => pick()}>{t('admin.holders.tutti', { n: d.summary.holders })}</Tab>
        <Tab $active={status === 'OPEN'} onClick={() => pick('OPEN')}>{t('admin.holders.acquistati', { n: c.OPEN })}</Tab>
        <Tab $active={status === 'REDEEMED'} onClick={() => pick('REDEEMED')}>{t('admin.holders.riscattati', { n: c.REDEEMED })}</Tab>
        <Tab $active={status === 'SOLD'} onClick={() => pick('SOLD')}>{t('admin.holders.rivenduti', { n: c.SOLD })}</Tab>
        {c.REFUNDED > 0 && <Tab $active={status === 'REFUNDED'} onClick={() => pick('REFUNDED')}>{t('admin.holders.rimborsati', { n: c.REFUNDED })}</Tab>}
      </Tabs>
      <Muted $size="0.82rem" style={{ marginBottom: 8 }}>
        {t('admin.holders.riepilogo', { holders: d.summary.holders, invested: formatBc(d.summary.invested), redeemed: formatBc(d.summary.redeemed), fees: formatBc(d.summary.resaleFees) })}
      </Muted>
      {d.items.length === 0 ? (
        <Muted>{t('admin.holders.nessuno')}</Muted>
      ) : (
        <TableScroll>
          <Table>
            <thead>
              <tr>
                <th>{byUser ? t('admin.holders.colTitolo') : t('admin.holders.colUtente')}</th>
                <th>{t('admin.holders.colStato')}</th>
                <th>{t('admin.holders.colAcquisto')}</th>
                <th>{t('admin.holders.colSpeso')}</th>
                <th>{t('admin.holders.colEsito')}</th>
                <th>{t('admin.holders.colRisultato')}</th>
              </tr>
            </thead>
            <tbody>
              {d.items.map((h) => (
                <tr key={h.holdingId} data-testid="holder-row" data-status={h.status}>
                  <td>
                    {byUser ? (
                      <>
                        <Link to={`/admin/contenuti/${h.contentType === 'MOVIE' ? 'movies' : 'tv-series'}/${h.contentId}`} style={{ fontWeight: 600 }}>{h.title}</Link>
                        <Muted $size="0.75rem">{h.contentType === 'MOVIE' ? t('common.film') : t('common.serieTv')}{h.seasonNumber ? ` · ${t('admin.holders.stagione', { n: h.seasonNumber })}` : ''}</Muted>
                      </>
                    ) : (
                      <>
                        <strong>{h.username ?? t('admin.holders.utenteCancellato')}</strong>
                        {h.email && <Muted $size="0.78rem">{h.email}</Muted>}
                      </>
                    )}
                    {h.contentType === 'TV_SERIES' && <Muted $size="0.75rem">{t('admin.holders.quote', { units: h.units })}</Muted>}
                  </td>
                  <td><Badge $tone={TONE[h.status]}>{statusLabel(h.status)}</Badge></td>
                  <td><Muted $size="0.82rem">{formatDate(h.firstPurchasedAt)}</Muted></td>
                  <td style={{ whiteSpace: 'nowrap' }}><Bc value={h.totalInvested} size={13} /></td>
                  <td><Muted $size="0.82rem">{outcome(h)}</Muted></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{h.profit === null ? '—' : <Gain value={h.profit} size={13} />}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableScroll>
      )}
      <Pagination page={page} totalPages={d.totalPages} onChange={setPage} />
    </div>
  );
}
