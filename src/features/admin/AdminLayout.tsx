import { NavLink, Outlet } from 'react-router';
import styled from 'styled-components';
import { Eye, FileClock, LayoutDashboard, Settings, Shield, Users } from '../../icons';
import { Badge } from '../../components/ui';
import { hasPermission, useAuthStore } from '../../store/auth';
import { t } from '../../i18n';
import { media } from '../../theme/theme';

const Bar = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 22px;
  padding: 8px;
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
`;

const Title = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0 6px;
  font-weight: 800;
  svg { color: ${({ theme }) => theme.colors.primary}; }
`;

const Nav = styled.nav`
  display: flex;
  gap: 4px;
  overflow-x: auto;
  flex: 1;
  min-width: 0;
  /* sul telefono le schede vanno su una riga intera, scorrevole */
  ${media.mobile} { flex-basis: 100%; }
`;

const Item = styled(NavLink)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: ${({ theme }) => theme.radii.md};
  font-weight: 500;
  white-space: nowrap;
  color: ${({ theme }) => theme.colors.textSecondary};
  &:hover { background: ${({ theme }) => theme.colors.surfaceAlt}; color: ${({ theme }) => theme.colors.text}; }
  &.active { background: ${({ theme }) => theme.colors.primary}; color: ${({ theme }) => theme.colors.onPrimary}; font-weight: 700; }
`;

/**
 * Area amministrativa: si apre nella parte destra dell'app, come le altre pagine, con le sue
 * schede in alto. Le voci seguono i permessi reali.
 */
export function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const can = (p: string) => hasPermission(user, p);
  const canContent = ['content.create', 'content.edit', 'content.publish', 'content.archive', 'content.purchases'].some(can);

  return (
    <>
      <Bar>
        <Title>
          <Shield size={18} aria-hidden /> {t('admin.adminLayout.amministrazione')}
          <Badge $tone="neutral">{user?.role === 'SUPERADMIN' ? t('admin.adminLayout.superadmin') : t('admin.adminLayout.admin')}</Badge>
        </Title>
        <Nav aria-label={t('admin.adminLayout.amministrazione')}>
          {can('dashboard.view') && <Item to="/admin" end><LayoutDashboard size={16} />{' '}{t('admin.adminLayout.dashboard')}</Item>}
          {canContent && <Item to="/admin/pubblicazione"><Eye size={16} />{' '}{t('admin.adminLayout.pubblicazione')}</Item>}
          {(can('users.view') || user?.role === 'SUPERADMIN') && <Item to="/admin/utenti"><Users size={16} />{' '}{t('admin.adminLayout.utenti')}</Item>}
          {can('audit.view') && <Item to="/admin/audit"><FileClock size={16} />{' '}{t('admin.adminLayout.auditLog')}</Item>}
          {user?.role === 'SUPERADMIN' && <Item to="/admin/impostazioni"><Settings size={16} />{' '}{t('admin.adminLayout.impostazioni')}</Item>}
        </Nav>
      </Bar>
      <Outlet />
    </>
  );
}
