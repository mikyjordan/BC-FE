import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import type { Paginated } from '../../api/types';
import { Alert, Bc, Muted, Pagination, Spinner, Tab, Table, TableScroll, Tabs } from '../../components/ui';
import { formatBc, formatDateTime, LEDGER_LABELS } from '../../components/format';
import { t } from '../../i18n';
import { HoldersTable } from './HoldersTable';

type Source = { kind: 'movies' | 'tv-series'; contentId: string } | { userId: string };

interface Movement {
  id: string;
  username?: string | null;
  email?: string | null;
  type: string;
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}
type MovementsPage = Paginated<Movement> & { summary?: { spent: number; received: number } };

/** Elenco dei movimenti del ledger: di un titolo (tutti gli utenti) o di un utente. */
function MovementsTable({ source }: { source: Source }) {
  const [page, setPage] = useState(1);
  const byUser = 'userId' in source;
  const path = byUser ? `/admin/users/${source.userId}/transactions` : `/admin/${source.kind}/${source.contentId}/transactions`;
  const q = useQuery({
    queryKey: ['admin', 'movements', path, page],
    queryFn: () => api<MovementsPage>(path, { query: { page, pageSize: 50 } }),
    placeholderData: keepPreviousData,
  });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <Alert $tone="error">{q.error.message}</Alert>;
  const d = q.data;
  if (!d) return null;
  return (
    <div data-testid="movements-table">
      <Muted $size="0.82rem" style={{ marginBottom: 8 }}>
        {d.summary
          ? t('admin.movements.riepilogo', { total: d.total, spent: formatBc(d.summary.spent), received: formatBc(d.summary.received) })
          : t('admin.movements.totale', { total: d.total })}
      </Muted>
      {d.items.length === 0 ? (
        <Muted>{t('admin.movements.nessuno')}</Muted>
      ) : (
        <TableScroll>
          <Table>
            <thead>
              <tr>
                <th>{t('admin.movements.colData')}</th>
                {!byUser && <th>{t('admin.movements.colUtente')}</th>}
                <th>{t('admin.movements.colTipo')}</th>
                <th>{t('admin.movements.colDescrizione')}</th>
                <th>{t('admin.movements.colImporto')}</th>
                <th>{t('admin.movements.colSaldo')}</th>
              </tr>
            </thead>
            <tbody>
              {d.items.map((m) => (
                <tr key={m.id} data-testid="movement-row" data-type={m.type}>
                  <td><Muted $size="0.8rem">{formatDateTime(m.createdAt)}</Muted></td>
                  {!byUser && (
                    <td>
                      <strong>{m.username ?? '—'}</strong>
                      {m.email && <Muted $size="0.75rem">{m.email}</Muted>}
                    </td>
                  )}
                  <td style={{ whiteSpace: 'nowrap' }}>{LEDGER_LABELS[m.type] ?? m.type}</td>
                  <td><Muted $size="0.82rem">{m.description}</Muted></td>
                  <td style={{ whiteSpace: 'nowrap' }}><Bc value={m.amount} size={13} /></td>
                  <td style={{ whiteSpace: 'nowrap' }}><Muted $size="0.82rem">{formatBc(m.balanceAfter)}</Muted></td>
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

/**
 * Area admin, "Movimenti": tutto quello che riguarda un titolo o un utente.
 *  - "Utenti e stato" / "Film e serie": chi possiede cosa, con lo stato (acquistato, riscattato, rivenduto…);
 *  - "Tutti i movimenti": ogni movimento del ledger, con importi e saldo.
 */
export function MovementsPanel({ source }: { source: Source }) {
  const [view, setView] = useState<'holdings' | 'ledger'>('holdings');
  const byUser = 'userId' in source;
  return (
    <div data-testid="movements-panel">
      <Tabs style={{ marginBottom: 12 }}>
        <Tab $active={view === 'holdings'} onClick={() => setView('holdings')}>{byUser ? t('admin.movements.filmESerie') : t('admin.movements.perUtente')}</Tab>
        <Tab $active={view === 'ledger'} onClick={() => setView('ledger')} data-testid="movements-ledger-tab">{t('admin.movements.elenco')}</Tab>
      </Tabs>
      {view === 'holdings' ? <HoldersTable source={source} /> : <MovementsTable source={source} />}
    </div>
  );
}
