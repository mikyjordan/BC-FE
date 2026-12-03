import type { ReactNode } from 'react';
import { Link } from 'react-router';
import styled from 'styled-components';
import { PublicInfoPage } from '../../components/layout/SiteChrome';
import { Alert, Card } from '../../components/ui';
import { t } from '../../i18n';

const Wrap = styled.div<{ $inApp?: boolean }>`
  max-width: 820px;
  margin: 0 auto;
  padding: ${({ $inApp }) => ($inApp ? '0' : '28px 16px 60px')};
  h1 { margin: ${({ $inApp }) => ($inApp ? '0 0 16px' : '24px 0 16px')}; }
  h2 { margin: 22px 0 8px; }
  p, li { color: ${({ theme }) => theme.colors.textSecondary}; }
  ul { padding-left: 20px; }
`;

function LegalLayout({ title, children, inApp }: { title: string; children: ReactNode; inApp?: boolean }) {
  return (
    <Wrap $inApp={inApp}>
      <h1>{title}</h1>
      <Alert $tone="warning" style={{ marginBottom: 18 }}>{t('legal.legalPages.bozzaDaSottoporreAVerifica')}</Alert>
      <Card>{children}</Card>
      <p style={{ marginTop: 16 }}>
        <Link to={inApp ? '/app/come-funziona' : '/come-funziona'} style={{ textDecoration: 'underline' }}>{t('legal.legalPages.comeFunzionaBustercinema')}</Link>
      </p>
    </Wrap>
  );
}

export function TermsPage() {
  return (
    <PublicInfoPage appPath="/app/termini">
      <TermsContent />
    </PublicInfoPage>
  );
}

export function TermsContent({ inApp }: { inApp?: boolean }) {
  return (
    <LegalLayout title={t('legal.legalPages.terminiECondizioni')} inApp={inApp}>
      <h2>{t('legal.legalPages.naturaDelServizio')}</h2>
      <p>{t('legal.legalPages.bustercinemaEUnGiocoDi')}</p>
      <h2>{t('legal.legalPages.bustercoin')}</h2>
      <ul>
        <li>{t('legal.legalPages.bustercoinEUnaValutaVirtuale')}</li>
        <li>{t('legal.legalPages.nonEDenaroNonE')}</li>
        <li>{t('legal.legalPages.lePartecipazioniAcquistateSonoVirtuali')}</li>
      </ul>
      <h2>{t('legal.legalPages.acquistoDeiFilm')}</h2>
      <ul>
        <li>{t('legal.legalPages.ogniFilmPuoEssereAcquistato')}</li>
        <li>{t('legal.legalPages.laPossibilitaDiAcquistareUn')}</li>
        <li>{t('legal.legalPages.ilRiscattoAccreditaLIncasso')}</li>
        <li>{t('legal.legalPages.allUscitaDalleSaleIl')}</li>
      </ul>
      <h2>{t('legal.legalPages.datiSuiContenuti')}</h2>
      <p>{t('legal.legalPages.iRendimentiVirtualiSiBasano')}</p>
      <h2>{t('common.premi')}</h2>
      <p>{t('legal.legalPages.eventualiPremiEVoucherSono')}</p>
    </LegalLayout>
  );
}

export function PrivacyPage() {
  return (
    <PublicInfoPage appPath="/app/privacy">
      <PrivacyContent />
    </PublicInfoPage>
  );
}

export function PrivacyContent({ inApp }: { inApp?: boolean }) {
  return (
    <LegalLayout title={t('legal.legalPages.informativaPrivacy')} inApp={inApp}>
      <h2>{t('legal.legalPages.datiTrattati')}</h2>
      <ul>
        <li>{t('legal.legalPages.datiDiAccountEmailNome')}</li>
        <li>{t('legal.legalPages.datiDiProfiloFacoltativiNome')}</li>
        <li>{t('legal.legalPages.datiDiGiocoMovimentiBustercoin')}</li>
        <li>{t('legal.legalPages.datiTecniciDiSessioneIndirizzo')}</li>
      </ul>
      <h2>{t('legal.legalPages.cookie')}</h2>
      <p>{t('legal.legalPages.utilizziamoUnSoloCookieTecnico')}</p>
      <h2>{t('legal.legalPages.diritti')}</h2>
      <p>{t('legal.legalPages.puoiChiedereAccessoRettificaO')}</p>
    </LegalLayout>
  );
}
