import { MAX_YEAR, MIN_YEAR } from '../../components/time';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router';
import styled, { useTheme } from 'styled-components';
import { ArrowLeft, CalendarClock, Eye } from 'lucide-react';
import { api, ApiError } from '../../api/client';
import { useAdminContent, useAdminMutation } from '../../api/hooks';
import type { AdminContent, ContentKindPath } from '../../api/types';
import { Alert, Badge, Bc, Button, Card, Checkbox, Field, Input, Muted, PageHeader, Select, Spinner, Stack, Tab, Tabs, Textarea } from '../../components/ui';
import { formatDateTime, STATUS_LABELS } from '../../components/format';
import { hasPermission, useAuthStore } from '../../store/auth';
import { media } from '../../theme/theme';
import { FIELDS, fromLocalInput, toFormValues, toLocalInput, toPayload, type FormValues } from './content-fields';
import { PublicationActions } from './publication-actions';
import { PreviewModal } from './PreviewModal';
import { statusTone } from './PublicationPage';
import { SeasonsSection } from './SeasonsSection';
import { BoxOfficeSection } from './BoxOfficeSection';
import { PosterField } from './PosterField';
import { adminPurchaseState, PurchaseBadge } from '../../components/PurchaseBadge';
import { NotificationSection } from './NotificationSection';
import { DateTimeInput } from './DateTimeInput';
import { MovieRulesSection } from './MovieRulesSection';
import { ContentDeletionSection } from './ContentDeletionSection';
import { HoldersTable } from './HoldersTable';
import { t, tx } from '../../i18n';
import { appNow, appNowMs } from '../../components/clock';

const FormGrid = styled.div`
  display: grid;
  gap: 14px;
  ${media.sm} { grid-template-columns: 1fr 1fr; }
  .wide { grid-column: 1 / -1; }
`;

/** Sezioni una sotto l'altra, nell'ordine in cui si prepara un titolo. */
const Sections = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 980px;
  > section { scroll-margin-top: calc(${({ theme }) => theme.layout.header} + 70px); }
`;

/** Barra delle sezioni (resta in alto mentre si scorre): porta alla sezione scelta. */
const SectionNav = styled.nav`
  position: sticky;
  top: calc(${({ theme }) => theme.layout.header} + 8px);
  z-index: 5;
  max-width: 980px;
  margin-bottom: 16px;
  padding: 8px;
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.colors.bg};
  > div { margin: 0; padding: 0; }
`;

function Section({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return (
    <Card>
      <h3 style={{ marginBottom: note ? 4 : 14 }}>{title}</h3>
      {note && <Muted $size="0.82rem" style={{ marginBottom: 14 }}>{note}</Muted>}
      {children}
    </Card>
  );
}

function errorText(e: unknown) {
  if (e instanceof ApiError) return e.details?.length ? `${e.message}: ${e.details.map((d) => `${d.path} — ${d.message}`).join('; ')}` : e.message;
  return e instanceof Error ? e.message : null;
}

/* ---------------- Dati editoriali ---------------- */
function EditorialForm({ kind, item }: { kind: ContentKindPath; item?: AdminContent }) {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const canEdit = item ? hasPermission(user, 'content.edit') : hasPermission(user, 'content.create');
  const [saved, setSaved] = useState(false);
  const [notify, setNotify] = useState(false);
  const { register, handleSubmit, reset, formState, watch, setValue } = useForm<FormValues>({ defaultValues: toFormValues(kind, item) });
  useEffect(() => reset(toFormValues(kind, item)), [item, kind, reset]);

  const mutation = useAdminMutation((payload: Record<string, unknown>) =>
    item
      ? api<AdminContent>(`/admin/${kind}/${item.id}`, { method: 'PATCH', body: payload })
      : api<AdminContent>(`/admin/${kind}`, { method: 'POST', body: payload }),
  );

  const onSubmit = handleSubmit((values) => {
    setSaved(false);
    mutation.mutate(item ? toPayload(kind, values) : { ...toPayload(kind, values), notifyOnPublish: notify }, {
      onSuccess: (res) => {
        const created = res as AdminContent;
        if (!item) navigate(`/admin/contenuti/${kind}/${created.id}`, { replace: true });
        else setSaved(true);
      },
    });
  });

  return (
    <Section title={t('admin.contentEditorPage.datiEditoriali')} note={!item ? t('admin.contentEditorPage.ilTitoloVerraCreatoIn') : undefined}>
      <form onSubmit={onSubmit}>
        <fieldset disabled={!canEdit} style={{ border: 0, padding: 0, margin: 0 }}>
          <FormGrid>
            {FIELDS[kind].map((f) => (
              <div key={f.name} className={f.wide || f.type === 'textarea' ? 'wide' : undefined}>
                <Field label={`${f.label}${f.required ? ' *' : ''}`} hint={f.hint}>
                  {f.type === 'image' ? (
                    <PosterField
                      value={watch(f.name) ?? ''}
                      onChange={(v) => setValue(f.name, v, { shouldDirty: true })}
                      disabled={!canEdit}
                      kind={kind === 'movies' ? 'MOVIE' : 'TV_SERIES'}
                    />
                  ) : f.type === 'textarea' ? (
                    <Textarea {...register(f.name, { required: f.required })} />
                  ) : f.type === 'select' ? (
                    <Select {...register(f.name)}>
                      {f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </Select>
                  ) : (
                    <Input
                      type={f.type === 'date' ? 'date' : f.type === 'int' ? 'number' : 'text'}
                      aria-invalid={!!formState.errors[f.name]}
                      {...register(f.name, { required: f.required })}
                    />
                  )}
                </Field>
              </div>
            ))}
          </FormGrid>
          {!item && (
            <Stack $gap={4} style={{ marginTop: 16 }}>
              <Checkbox data-testid="create-notify">
                <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
                <span>{t('admin.contentEditorPage.avvisaUtenti')}</span>
              </Checkbox>
              <Muted $size="0.8rem">{t('admin.contentEditorPage.avvisaUtentiNota')}</Muted>
            </Stack>
          )}
        </fieldset>
        <Stack $gap={10} style={{ marginTop: 16 }}>
          {mutation.error && <Alert $tone="error">{errorText(mutation.error)}</Alert>}
          {saved && <Alert $tone="success">{t('admin.contentEditorPage.modificheSalvate')}</Alert>}
          {canEdit ? (
            <div><Button type="submit" disabled={mutation.isPending}>{item ? t('admin.contentEditorPage.salvaModifiche') : t('admin.contentEditorPage.creaInBozza')}</Button></div>
          ) : (
            <Muted $size="0.85rem">{t('admin.contentEditorPage.nonHaiIlPermessoDi')}</Muted>
          )}
        </Stack>
      </form>
    </Section>
  );
}

/* ---------------- Pubblicazione: subito ("Pubblica ora") oppure programmata ---------------- */
function PublicationSection({ kind, item }: { kind: ContentKindPath; item: AdminContent }) {
  const user = useAuthStore((s) => s.user);
  const canPublish = hasPermission(user, 'content.publish');
  const [when, setWhen] = useState('');
  const [whenError, setWhenError] = useState<string | null>(null);
  const schedule = useAdminMutation((publishAt: string) =>
    api(`/admin/${kind}/${item.id}/schedule`, { method: 'POST', body: { publishAt, confirm: true } }),
  );
  const cancel = useAdminMutation(() => api(`/admin/${kind}/${item.id}/schedule`, { method: 'DELETE' }));
  const canSchedule = canPublish && (item.publicationStatus === 'DRAFT' || item.publicationStatus === 'HIDDEN');

  return (
    <Section title={t('admin.contentEditorPage.pubblicazione')}>
      <Stack $gap={14}>
        <Stack $row $gap={10} $align="center" $wrap>
          <Badge $tone={statusTone(item.publicationStatus)}>{STATUS_LABELS[item.publicationStatus]}</Badge>
          <Muted $size="0.85rem">{item.publishedAt ? t('admin.contentEditorPage.ultimaPubblicazionePublishedat', { publishedAt: formatDateTime(item.publishedAt) }) : t('admin.contentEditorPage.maiPubblicato')}</Muted>
        </Stack>
        <PublicationActions kind={kind} item={item} size="md" />
        {!canPublish && <Muted $size="0.85rem">{t('admin.contentEditorPage.nonHaiIlPermessoDi2')}</Muted>}

        {item.scheduledPublishAt ? (
          <Alert $tone="warning">
            <Stack $row $justify="space-between" $align="center" $wrap $gap={8}>
              <span><CalendarClock size={14} />{' '}{tx('admin.contentEditorPage.pubblicazioneProgrammataEConfermataPer', { scheduledPublishAt: formatDateTime(item.scheduledPublishAt) })}</span>
              {canPublish && <Button $size="sm" $variant="secondary" onClick={() => cancel.mutate(undefined)} disabled={cancel.isPending}>{t('admin.contentEditorPage.annullaProgrammazione')}</Button>}
            </Stack>
          </Alert>
        ) : (
          canSchedule && (
            <Stack $gap={10} data-testid="schedule-publication">
              <Muted $size="0.85rem">{t('admin.contentEditorPage.oppureProgramma')}</Muted>
              <Field label={t('admin.contentEditorPage.programmaLaPubblicazione')} error={whenError ?? undefined} hint={t('admin.contentEditorPage.pubblicazioneAutomaticaNota')}>
                <DateTimeInput value={when} invalid={!!whenError} defaultTime="00:00" onChange={(v) => { setWhen(v); setWhenError(null); }} />
              </Field>
              {schedule.error && <Alert $tone="error">{errorText(schedule.error)}</Alert>}
              <div>
                <Button
                  $variant="secondary"
                  disabled={!when || schedule.isPending}
                  onClick={() => {
                    const at = fromLocalInput(when);
                    if (!at) return setWhenError(t('common.dataNonValida', { min: MIN_YEAR, max: MAX_YEAR }));
                    if (new Date(at).getTime() <= appNowMs()) return setWhenError(t('admin.contentEditorPage.dataFutura'));
                    schedule.mutate(at, { onSuccess: () => setWhen('') });
                  }}
                >
                  <CalendarClock size={15} />{' '}{t('admin.contentEditorPage.programma')}</Button>
              </div>
            </Stack>
          )
        )}
      </Stack>
    </Section>
  );
}

/* ---------------- Visibilità (serie TV; per i film è nelle Regole) ---------------- */
function VisibilitySection({ kind, item }: { kind: ContentKindPath; item: AdminContent }) {
  const user = useAuthStore((s) => s.user);
  const can = hasPermission(user, 'content.publish');
  const mutation = useAdminMutation((body: Record<string, unknown>) => api(`/admin/${kind}/${item.id}/visibility`, { method: 'PATCH', body }));
  // Data "disponibile dal" impostata prima che il campo venisse tolto: si può solo rimuovere.
  const legacyAvailableFrom = item.availableFrom && new Date(item.availableFrom).getTime() > appNowMs() ? item.availableFrom : null;

  type FlagKey = 'showOnHomepage' | 'showInLeaderboards';
  // Stato ottimistico: la casella cambia subito e torna indietro se il server rifiuta.
  const [flags, setFlags] = useState({ showOnHomepage: item.showOnHomepage, showInLeaderboards: item.showInLeaderboards });
  useEffect(
    () => setFlags({ showOnHomepage: item.showOnHomepage, showInLeaderboards: item.showInLeaderboards }),
    [item.showOnHomepage, item.showInLeaderboards],
  );
  const toggle = (key: FlagKey, label: string) => (
    <Checkbox>
      <input
        type="checkbox"
        disabled={!can}
        checked={flags[key]}
        onChange={(e) => {
          const value = e.target.checked;
          setFlags((f) => ({ ...f, [key]: value }));
          mutation.mutate({ [key]: value }, { onError: () => setFlags((f) => ({ ...f, [key]: !value })) });
        }}
      />
      {label}
    </Checkbox>
  );

  return (
    <Section title={t('admin.contentEditorPage.visibilita')} note={t('admin.contentEditorPage.questiFlagHannoEffettoSolo')}>
      <Stack $gap={10}>
        {toggle('showOnHomepage', t('admin.contentEditorPage.mostraNellaHomepage'))}
        {toggle('showInLeaderboards', t('admin.contentEditorPage.includiNelleClassifiche'))}
        {legacyAvailableFrom && (
          <Alert $tone="warning" data-testid="legacy-available-from">
            <Stack $gap={8}>
              <span>{t('admin.contentEditorPage.disponibileDalPrecedente', { date: formatDateTime(legacyAvailableFrom) })}</span>
              {can && (
                <div>
                  <Button $size="sm" $variant="secondary" disabled={mutation.isPending} onClick={() => mutation.mutate({ availableFrom: null })}>{t('admin.contentEditorPage.rimuoviDisponibileDal')}</Button>
                </div>
              )}
            </Stack>
          </Alert>
        )}
        {mutation.error && <Alert $tone="error">{errorText(mutation.error)}</Alert>}
      </Stack>
    </Section>
  );
}

/* ---------------- Acquisti (serie TV; per i film è nelle Regole) ---------------- */
type PurchaseField = 'priceBc' | 'purchaseOpensAt' | 'purchaseClosesAt';

function PurchaseSection({ kind, item }: { kind: ContentKindPath; item: AdminContent }) {
  const user = useAuthStore((s) => s.user);
  const can = hasPermission(user, 'content.purchases');
  // Apertura da indicare (proposta: adesso); chiusura con l'ora proposta alle 23:59.
  const initial = () => ({
    price: item.priceBc ? String(item.priceBc) : '',
    opens: toLocalInput(item.purchaseOpensAt) || toLocalInput(appNow().toISOString()),
    closes: toLocalInput(item.purchaseClosesAt),
  });
  const [price, setPrice] = useState(initial().price);
  const [opens, setOpens] = useState(initial().opens);
  const [closes, setCloses] = useState(initial().closes);
  const [errors, setErrors] = useState<Partial<Record<PurchaseField, string>>>({});
  const [saved, setSaved] = useState<string | null>(null);
  const mutation = useAdminMutation((body: Record<string, unknown>) => api(`/admin/${kind}/${item.id}/purchase-settings`, { method: 'PATCH', body }));
  // Riallinea i campi quando il record viene ricaricato dal server.
  useEffect(() => {
    const v = initial();
    setPrice(v.price);
    setOpens(v.opens);
    setCloses(v.closes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.priceBc, item.purchaseOpensAt, item.purchaseClosesAt]);
  const seasonScoped = item.holdingScope === 'SEASON';

  /** Validazione lato frontend: tutti e tre i campi sono obbligatori (il backend applica le stesse regole). */
  const validate = () => {
    const e: Partial<Record<PurchaseField, string>> = {};
    const n = Number(price);
    if (!price) e.priceBc = t('admin.contentEditorPage.ilPrezzoEObbligatorio');
    else if (!Number.isInteger(n) || n <= 0) e.priceBc = t('admin.contentEditorPage.inserisciUnNumeroInteroMaggiore');
    if (!opens) e.purchaseOpensAt = t('admin.contentEditorPage.lAperturaDegliAcquistiE');
    else if (!fromLocalInput(opens)) e.purchaseOpensAt = t('common.dataNonValida', { min: MIN_YEAR, max: MAX_YEAR });
    if (!closes) e.purchaseClosesAt = t('admin.contentEditorPage.laChiusuraDegliAcquistiE');
    else if (!fromLocalInput(closes)) e.purchaseClosesAt = t('common.dataNonValida', { min: MIN_YEAR, max: MAX_YEAR });
    else if (opens && new Date(fromLocalInput(closes)!) <= new Date(fromLocalInput(opens)!)) e.purchaseClosesAt = t('admin.contentEditorPage.laChiusuraDeveSeguireL');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = (extra: Record<string, unknown> = {}, message = t('admin.contentEditorPage.impostazioniSalvate')) => {
    setSaved(null);
    if (!validate()) return;
    mutation.mutate(
      { priceBc: Number.parseInt(price, 10), purchaseOpensAt: fromLocalInput(opens), purchaseClosesAt: fromLocalInput(closes), ...extra },
      {
        onSuccess: () => setSaved(message),
        onError: (err) => {
          if (err instanceof ApiError && err.details) {
            setErrors(Object.fromEntries(err.details.map((d) => [d.path, d.message])) as Partial<Record<PurchaseField, string>>);
          }
        },
      },
    );
  };

  const suspend = () => {
    setSaved(null);
    mutation.mutate({ purchasesEnabled: false }, { onSuccess: () => setSaved(t('admin.contentEditorPage.acquistiSospesi')) });
  };

  return (
    <Section title={t('admin.contentEditorPage.acquisti')} note={seasonScoped ? t('admin.contentEditorPage.serieAcquistabilePerStagioneIl') : t('admin.contentEditorPage.tuttiICampiSonoObbligatori')}>
      <Stack $gap={12}>
        <Stack $row $justify="space-between" $align="center">
          <PurchaseBadge {...adminPurchaseState(item)} />
          {item.priceBc ? <Bc value={item.priceBc} size={14} /> : null}
        </Stack>
        <Field label={t('admin.contentEditorPage.prezzoPerQuotaBustercoin')} error={errors.priceBc}>
          <Input type="number" min={1} required aria-invalid={!!errors.priceBc} value={price} disabled={!can} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <Field label={t('admin.contentEditorPage.aperturaAcquisti')} error={errors.purchaseOpensAt}>
          <Input type="datetime-local" required aria-invalid={!!errors.purchaseOpensAt} value={opens} disabled={!can} onChange={(e) => setOpens(e.target.value)} />
        </Field>
        <Field label={t('admin.contentEditorPage.chiusuraAcquisti')} error={errors.purchaseClosesAt} hint={t('admin.contentEditorPage.oraPredefinita2359')}>
          <DateTimeInput value={closes} invalid={!!errors.purchaseClosesAt} disabled={!can} onChange={setCloses} />
        </Field>
        {mutation.error && !Object.keys(errors).length && <Alert $tone="error">{errorText(mutation.error)}</Alert>}
        {saved && <Alert $tone="success">{saved}</Alert>}
        {can ? (
          <Stack $row $gap={8} $wrap>
            <Button $variant="gold" disabled={mutation.isPending} onClick={() => save()}>{t('admin.contentEditorPage.salvaPrezzoEDate')}</Button>
            {item.purchasesEnabled ? (
              <Button $variant="secondary" disabled={mutation.isPending} onClick={suspend}>{t('admin.contentEditorPage.sospendiAcquisti')}</Button>
            ) : (
              <Button $variant="secondary" disabled={mutation.isPending || item.publicationStatus === 'ARCHIVED'} onClick={() => save({ purchasesEnabled: true }, t('admin.contentEditorPage.acquistiAbilitati'))}>{t('admin.contentEditorPage.abilitaAcquisti')}</Button>
            )}
          </Stack>
        ) : (
          <Muted $size="0.85rem">{t('admin.contentEditorPage.nonHaiIlPermessoDi3')}</Muted>
        )}
      </Stack>
    </Section>
  );
}

export function ContentEditorPage() {
  const theme = useTheme();
  const { kind: kindParam, id } = useParams();
  const kind: ContentKindPath = kindParam === 'tv-series' ? 'tv-series' : 'movies';
  const isNew = id === 'nuovo';
  const q = useAdminContent(kind, isNew ? undefined : id);
  const [preview, setPreview] = useState(false);
  const isSuperadmin = useAuthStore((s) => s.user?.role === 'SUPERADMIN');
  // Chi ha acquistato il titolo: serve il permesso "Consultare saldi e transazioni".
  const canSeeHolders = hasPermission(useAuthStore((s) => s.user), 'wallet.view');
  const [active, setActive] = useState('dati');
  const sections = [
    { id: 'dati', label: t('admin.editorTabs.datiEditoriali') },
    ...(kind === 'movies'
      ? [
          { id: 'regole', label: t('admin.editorTabs.regole') },
          { id: 'avviso', label: t('admin.editorTabs.avviso') },
          { id: 'pubblicazione', label: t('admin.editorTabs.pubblicazione') },
          { id: 'incasso', label: t('admin.editorTabs.incasso') },
        ]
      : [
          { id: 'visibilita', label: t('admin.editorTabs.visibilita') },
          { id: 'acquisti', label: t('admin.editorTabs.acquisti') },
          { id: 'avviso', label: t('admin.editorTabs.avviso') },
          { id: 'pubblicazione', label: t('admin.editorTabs.pubblicazione') },
          { id: 'stagioni', label: t('admin.editorTabs.stagioni') },
        ]),
    ...(canSeeHolders ? [{ id: 'acquirenti', label: t('admin.editorTabs.acquirenti') }] : []),
    ...(isSuperadmin ? [{ id: 'elimina', label: t('admin.editorTabs.elimina') }] : []),
  ];
  const goTo = (id: string) => {
    setActive(id);
    document.getElementById(`sez-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const label = kind === 'movies' ? t('admin.contentEditorPage.film') : t('admin.contentEditorPage.serieTv');

  if (!isNew && q.isLoading) return <Spinner />;
  if (!isNew && !q.data) return <Alert $tone="error">{t('admin.contentEditorPage.contenutoNonTrovato')}</Alert>;
  const item = q.data;

  return (
    <>
      <Link to={`/admin/pubblicazione?tipo=${kind}${item ? `&stato=${item.publicationStatus}` : ''}`} style={{ display: 'inline-flex', gap: 6, alignItems: 'center', marginBottom: 14, color: theme.colors.textMuted }}>
        <ArrowLeft size={16} />{' '}{t('admin.contentEditorPage.pubblicazione')}</Link>
      <PageHeader
        title={item ? item.title : t('admin.contentEditorPage.nuovoLabel', { label })}
        subtitle={item ? t('admin.contentEditorPage.idIdFonteSourceV', { id: item.id, source: item.source, v: item.externalId ? ` (${item.externalId})` : '' }) : undefined}
        actions={item && <Button $variant="secondary" onClick={() => setPreview(true)}><Eye size={15} />{' '}{t('admin.contentEditorPage.anteprimaPubblica')}</Button>}
      />
      {item && (
        <SectionNav aria-label={t('admin.editorTabs.etichetta')}>
          <Tabs>
            {sections.map((s) => (
              <Tab key={s.id} $active={active === s.id} onClick={() => goTo(s.id)} data-testid={`tab-${s.id}`}>
                {s.label}
              </Tab>
            ))}
          </Tabs>
        </SectionNav>
      )}
      <Sections>
        {/* Ordine: Dati editoriali, Regole, Avviso email, Pubblicazione, Incasso, Elimina definitivamente */}
        <section id="sez-dati"><EditorialForm kind={kind} item={item} /></section>
        {item && kind === 'movies' && (
          <>
            <section id="sez-regole"><MovieRulesSection movie={item} /></section>
            <section id="sez-avviso"><NotificationSection kind={kind} item={item} /></section>
            <section id="sez-pubblicazione"><PublicationSection kind={kind} item={item} /></section>
            <section id="sez-incasso"><BoxOfficeSection movie={item} /></section>
          </>
        )}
        {item && kind === 'tv-series' && (
          <>
            <section id="sez-visibilita"><VisibilitySection kind={kind} item={item} /></section>
            <section id="sez-acquisti"><PurchaseSection kind={kind} item={item} /></section>
            <section id="sez-avviso"><NotificationSection kind={kind} item={item} /></section>
            <section id="sez-pubblicazione"><PublicationSection kind={kind} item={item} /></section>
            <section id="sez-stagioni"><SeasonsSection seriesId={item.id} /></section>
          </>
        )}
        {item && canSeeHolders && (
          <section id="sez-acquirenti">
            <Card data-testid="content-holders">
              <h3 style={{ marginBottom: 10 }}>{t('admin.holders.titoloContenuto')}</h3>
              <HoldersTable source={{ kind, contentId: item.id }} />
            </Card>
          </section>
        )}
        {item && isSuperadmin && <section id="sez-elimina"><ContentDeletionSection kind={kind} item={item} /></section>}
      </Sections>
      {preview && item && <PreviewModal kind={kind} id={item.id} status={item.publicationStatus} onClose={() => setPreview(false)} />}
    </>
  );
}
