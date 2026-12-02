import { useState } from 'react';
import styled from 'styled-components';
import { Coins, KeyRound, ReceiptText, Search, ShieldBan, ShieldCheck, Trash2 } from 'lucide-react';
import { api, newIdempotencyKey } from '../../api/client';
import { useAdminMutation, useAdminPermissions, useAdminUsers, useUserDeletionPreview } from '../../api/hooks';
import type { AdminUserRow } from '../../api/types';
import { Modal } from '../../components/Modal';
import { Alert, Badge, Bc, Button, Card, Checkbox, Field, Input, Muted, PageHeader, Pagination, Select, Spinner, Stack, Table, TableScroll } from '../../components/ui';
import { formatDate, formatBc, formatNumber } from '../../components/format';
import { hasPermission, useAuthStore } from '../../store/auth';
import { t, tx } from '../../i18n';
import { MovementsPanel } from './MovementsPanel';

/** Nome utente cliccabile: apre i film e le serie che ha acquistato. */
const LinkButton = styled.button`
  all: unset;
  cursor: pointer;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.primaryText};
  &:hover, &:focus-visible { text-decoration: underline; }
`;

function PermissionsModal({ user, onClose }: { user: AdminUserRow; onClose: () => void }) {
  const perms = useAdminPermissions();
  const [selected, setSelected] = useState<string[]>(user.permissions);
  const m = useAdminMutation((permissions: string[]) => api(`/admin/users/${user.id}/permissions`, { method: 'PUT', body: { permissions } }));
  return (
    <Modal title={t('admin.usersPage.permessiDiUsername', { username: user.username })} onClose={onClose}>
      <Stack $gap={10}>
        <Muted $size="0.85rem">{t('admin.usersPage.unAdminNonHaAlcun')}</Muted>
        <Muted $size="0.85rem">{t('admin.usersPage.riservatiSuperadmin')}</Muted>
        {perms.data?.items.map((p) => (
          <Checkbox key={p.key}>
            <input
              type="checkbox"
              checked={selected.includes(p.key)}
              onChange={(e) => setSelected((s) => (e.target.checked ? [...s, p.key] : s.filter((x) => x !== p.key)))}
            />
            <span>{p.label} <Muted as="span" $size="0.75rem">({p.key})</Muted></span>
          </Checkbox>
        ))}
        {m.error && <Alert $tone="error">{m.error.message}</Alert>}
        <Stack $row $gap={8} $justify="flex-end">
          <Button $variant="secondary" onClick={onClose}>{t('admin.usersPage.annulla')}</Button>
          <Button disabled={m.isPending} onClick={() => m.mutate(selected, { onSuccess: onClose })}>{t('admin.usersPage.salvaPermessi')}</Button>
        </Stack>
      </Stack>
    </Modal>
  );
}

function AdjustModal({ user, onClose }: { user: AdminUserRow; onClose: () => void }) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [type, setType] = useState<'ADMIN_ADJUSTMENT' | 'REFUND'>('ADMIN_ADJUSTMENT');
  // Chiave stabile per questa rettifica: un doppio invio non duplica il movimento.
  const [key] = useState(newIdempotencyKey);
  const m = useAdminMutation(() =>
    api(`/admin/users/${user.id}/wallet-adjustments`, { method: 'POST', body: { amount: Number(amount), reason, type, idempotencyKey: key } }),
  );
  const n = Number(amount);
  const valid = Number.isInteger(n) && n !== 0 && reason.trim().length >= 5;
  return (
    <Modal title={t('admin.usersPage.rettificaCompensativaUsername', { username: user.username })} onClose={onClose}>
      <Stack $gap={12}>
        <Alert $tone="info">{t('admin.usersPage.iMovimentiEsistentiNonVengono')}</Alert>
        <Muted>{tx('admin.usersPage.saldoAttualeV', { v: user.balance !== null ? formatBc(user.balance) : '—' })}</Muted>
        <Field label={t('admin.usersPage.importoNegativoPerAddebitare')}>
          <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label={t('admin.usersPage.tipo')}>
          <Select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            <option value="ADMIN_ADJUSTMENT">{t('admin.usersPage.rettificaAmministrativa')}</option>
            <option value="REFUND">{t('admin.usersPage.rimborso')}</option>
          </Select>
        </Field>
        <Field label={t('admin.usersPage.motivazioneObbligatoria')}>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        {m.error && <Alert $tone="error">{m.error.message}</Alert>}
        {m.isSuccess && <Alert $tone="success">{t('admin.usersPage.rettificaRegistrata')}</Alert>}
        <Stack $row $gap={8} $justify="flex-end">
          <Button $variant="secondary" onClick={onClose}>{t('admin.usersPage.chiudi')}</Button>
          <Button $variant="gold" disabled={!valid || m.isPending || m.isSuccess} onClick={() => m.mutate(undefined)}>{tx('admin.usersPage.registraV', { v: valid ? formatBc(n, true) : '' })}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
}

function DeleteUserModal({ user, onClose, onDeleted }: { user: AdminUserRow; onClose: () => void; onDeleted: (username: string) => void }) {
  const preview = useUserDeletionPreview(user.id);
  const [confirm, setConfirm] = useState('');
  const m = useAdminMutation(() => api<{ username: string }>(`/admin/users/${user.id}`, { method: 'DELETE', body: { confirmUsername: confirm } }));
  const p = preview.data;
  const ok = confirm.trim() === user.username;
  return (
    <Modal title={t('admin.usersPage.eliminaUtenteTitolo', { username: user.username })} onClose={onClose}>
      <Stack $gap={12} data-testid="delete-user-modal">
        <Alert $tone="error">{t('admin.usersPage.eliminaIrreversibile')}</Alert>
        {preview.isLoading ? <Spinner /> : p && (
          <Card $padding="12px 14px">
            <Stack $gap={4}>
              <span>{tx('admin.usersPage.eliminaRiepilogoUtente', { username: <strong>{p.username}</strong>, email: p.email })}</span>
              <span>{tx('admin.usersPage.eliminaRiepilogoSaldo', { balance: <Bc value={p.balance} size={13} /> })}</span>
              <span>{t('admin.usersPage.eliminaRiepilogoMovimenti', { transactions: formatNumber(p.transactions), holdings: formatNumber(p.holdings), open: formatNumber(p.openHoldings) })}</span>
            </Stack>
          </Card>
        )}
        <Muted $size="0.85rem">{t('admin.usersPage.eliminaAudit')}</Muted>
        <Field label={t('admin.usersPage.eliminaConferma', { username: user.username })}>
          <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
        </Field>
        {m.error && <Alert $tone="error">{m.error.message}</Alert>}
        <Stack $row $gap={8} $justify="flex-end">
          <Button $variant="secondary" onClick={onClose}>{t('admin.usersPage.annulla')}</Button>
          <Button $variant="danger" disabled={!ok || m.isPending || !p?.deletable} onClick={() => m.mutate(undefined, { onSuccess: () => onDeleted(user.username) })}>
            {m.isPending ? t('admin.usersPage.eliminazioneInCorso') : t('admin.usersPage.eliminaDefinitivamente')}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
}

function HoldingsModal({ user, onClose }: { user: AdminUserRow; onClose: () => void }) {
  return (
    <Modal title={t('admin.movements.titoloUtente', { username: user.username })} onClose={onClose} wide>
      <MovementsPanel source={{ userId: user.id }} />
    </Modal>
  );
}

export function UsersPage() {
  const me = useAuthStore((s) => s.user);
  const isSuper = me?.role === 'SUPERADMIN';
  // Rettifiche del saldo (in positivo e in negativo) e cancellazione degli utenti: solo il Superadmin.
  const canAdjust = isSuper;
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [search, setSearch] = useState<string | undefined>();
  const [role, setRole] = useState<string>('');
  const users = useAdminUsers(page, search, role || undefined);
  const [permsFor, setPermsFor] = useState<AdminUserRow | null>(null);
  const [adjustFor, setAdjustFor] = useState<AdminUserRow | null>(null);
  const [deleteFor, setDeleteFor] = useState<AdminUserRow | null>(null);
  const [holdingsFor, setHoldingsFor] = useState<AdminUserRow | null>(null);
  // Film e serie acquistati: permesso "Consultare saldi e transazioni".
  const canSeeHoldings = hasPermission(me, 'wallet.view');
  const [deleted, setDeleted] = useState<string | null>(null);
  const setRoleM = useAdminMutation((v: { id: string; role: 'USER' | 'ADMIN' }) => api(`/admin/users/${v.id}/role`, { method: 'PATCH', body: { role: v.role } }));
  const setStatusM = useAdminMutation((v: { id: string; status: 'ACTIVE' | 'SUSPENDED' }) => api(`/admin/users/${v.id}/status`, { method: 'PATCH', body: { status: v.status } }));

  if (!hasPermission(me, 'users.view')) return <Alert $tone="warning">{t('admin.usersPage.nonHaiIlPermessoDi')}</Alert>;

  return (
    <>
      <PageHeader title={t('admin.usersPage.utentiRuoliEPermessi')} subtitle={t('admin.usersPage.ilRuoloSuperadminSiAssegna')} />
      <form onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(q.trim() || undefined); }}>
        <Stack $row $gap={10} $wrap style={{ marginBottom: 16 }}>
          <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 420 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 13, opacity: 0.5 }} />
            <Input placeholder={t('admin.usersPage.emailONomeUtente')} value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 36 }} aria-label={t('admin.usersPage.cercaUtenti')} />
          </div>
          <Select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} style={{ maxWidth: 180 }} aria-label={t('admin.usersPage.ruolo')}>
            <option value="">{t('admin.usersPage.tuttiIRuoli')}</option>
            <option value="USER">USER</option>
            <option value="ADMIN">ADMIN</option>
            <option value="SUPERADMIN">SUPERADMIN</option>
          </Select>
        </Stack>
      </form>
      {deleted && <Alert $tone="success" style={{ marginBottom: 12 }}>{t('admin.usersPage.utenteEliminato', { username: deleted })}</Alert>}
      {(setRoleM.error || setStatusM.error) && <Alert $tone="error" style={{ marginBottom: 12 }}>{(setRoleM.error ?? setStatusM.error)!.message}</Alert>}
      <Card $padding="6px 10px">
        {users.isLoading ? <Spinner /> : (
          <TableScroll>
            <Table>
              <thead><tr><th>{t('admin.usersPage.utente')}</th><th>{t('admin.usersPage.ruolo')}</th><th>{t('admin.usersPage.stato')}</th><th>{t('admin.usersPage.saldo')}</th><th>{t('admin.usersPage.registrato')}</th><th /></tr></thead>
              <tbody>
                {users.data?.items.map((u) => (
                  <tr key={u.id}>
                    <td>
                      {canSeeHoldings ? (
                        <LinkButton type="button" onClick={() => setHoldingsFor(u)} title={t('admin.movements.apri')}>{u.username}</LinkButton>
                      ) : (
                        <strong>{u.username}</strong>
                      )}
                      <Muted $size="0.8rem">{u.email}</Muted>
                      {!u.emailVerifiedAt && <Badge $tone="amber" style={{ marginTop: 4 }}>{t('admin.usersPage.emailDaConfermare')}</Badge>}
                    </td>
                    <td>
                      {isSuper && u.role !== 'SUPERADMIN' && u.id !== me?.id ? (
                        <Select value={u.role} onChange={(e) => setRoleM.mutate({ id: u.id, role: e.target.value as 'USER' | 'ADMIN' })} style={{ maxWidth: 120, padding: '6px 8px' }} aria-label={t('admin.usersPage.ruoloDiUsername', { username: u.username })}>
                          <option value="USER">USER</option>
                          <option value="ADMIN">ADMIN</option>
                        </Select>
                      ) : (
                        <Badge $tone={u.role === 'SUPERADMIN' ? 'gold' : u.role === 'ADMIN' ? 'blue' : 'neutral'}>{u.role}</Badge>
                      )}
                      {u.role === 'ADMIN' && <Muted $size="0.72rem">{tx('admin.usersPage.lengthPermessi', { length: u.permissions.length })}</Muted>}
                    </td>
                    <td><Badge $tone={u.status === 'ACTIVE' ? 'green' : 'red'}>{u.status === 'ACTIVE' ? t('admin.usersPage.attivo') : t('admin.usersPage.sospeso')}</Badge></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{u.balance !== null ? <Bc value={u.balance} size={13} /> : '—'}</td>
                    <td><Muted $size="0.85rem">{formatDate(u.createdAt)}</Muted></td>
                    <td>
                      <Stack $row $gap={4} $justify="flex-end">
                        {canSeeHoldings && <Button $size="sm" $variant="ghost" onClick={() => setHoldingsFor(u)} title={t('admin.movements.apri')} aria-label={`${t('admin.movements.apri')}: ${u.username}`} data-testid="user-holdings-open"><ReceiptText size={14} /></Button>}
                        {isSuper && u.role === 'ADMIN' && <Button $size="sm" $variant="ghost" onClick={() => setPermsFor(u)} title={t('admin.usersPage.permessi')}><KeyRound size={14} /></Button>}
                        {canAdjust && u.role !== 'SUPERADMIN' && <Button $size="sm" $variant="ghost" onClick={() => setAdjustFor(u)} title={t('admin.usersPage.rettificaSaldo')} aria-label={t('admin.usersPage.rettificaSaldoDi', { username: u.username })}><Coins size={14} /></Button>}
                        {isSuper && u.role !== 'SUPERADMIN' && u.id !== me?.id && (
                          u.status === 'ACTIVE'
                            ? <Button $size="sm" $variant="ghost" onClick={() => setStatusM.mutate({ id: u.id, status: 'SUSPENDED' })} title={t('admin.usersPage.sospendi')}><ShieldBan size={14} /></Button>
                            : <Button $size="sm" $variant="ghost" onClick={() => setStatusM.mutate({ id: u.id, status: 'ACTIVE' })} title={t('admin.usersPage.riattiva')}><ShieldCheck size={14} /></Button>
                        )}
                        {isSuper && u.role !== 'SUPERADMIN' && u.id !== me?.id && (
                          <Button $size="sm" $variant="ghost" onClick={() => { setDeleted(null); setDeleteFor(u); }} title={t('admin.usersPage.eliminaUtente')} aria-label={t('admin.usersPage.eliminaUtenteDi', { username: u.username })}><Trash2 size={14} /></Button>
                        )}
                      </Stack>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableScroll>
        )}
      </Card>
      {users.data && <Pagination page={page} totalPages={users.data.totalPages} onChange={setPage} />}
      {holdingsFor && <HoldingsModal user={holdingsFor} onClose={() => setHoldingsFor(null)} />}
      {permsFor && <PermissionsModal user={permsFor} onClose={() => setPermsFor(null)} />}
      {adjustFor && <AdjustModal user={adjustFor} onClose={() => setAdjustFor(null)} />}
      {deleteFor && <DeleteUserModal user={deleteFor} onClose={() => setDeleteFor(null)} onDeleted={(name) => { setDeleteFor(null); setDeleted(name); }} />}
    </>
  );
}
