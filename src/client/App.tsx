import { Layout, Menu } from 'antd';
import {
  DashboardOutlined,
  WalletOutlined,
  TransactionOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Accounts from './pages/Accounts';
import Transactions from './pages/Transactions';
import Settings from './pages/Settings';

const { Header, Sider, Content } = Layout;

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: '资产负债表' },
  { key: '/accounts', icon: <WalletOutlined />, label: '账户管理' },
  { key: '/transactions', icon: <TransactionOutlined />, label: '流水记录' },
  { key: '/settings', icon: <SettingOutlined />, label: '设置' },
];

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const selectedKey =
    menuItems.find((m) => m.key !== '/' && location.pathname.startsWith(m.key))?.key ??
    (location.pathname === '/' ? '/' : '/');

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider breakpoint="lg" collapsedWidth="0" style={{ background: '#fff' }}>
        <div
          style={{
            padding: '20px 16px',
            fontWeight: 700,
            fontSize: 18,
            color: '#1677ff',
            textAlign: 'center',
          }}
        >
          Wealth Tracker
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ borderRight: 0 }}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            borderBottom: '1px solid #f0f0f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontSize: 16, fontWeight: 500 }}>
            {menuItems.find((m) => m.key === selectedKey)?.label}
          </span>
        </Header>
        <Content>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  );
}
