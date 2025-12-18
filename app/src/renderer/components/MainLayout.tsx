import { useState } from 'react'
import { Layout, Menu } from 'antd'
import {
  ThunderboltOutlined,
  FileTextOutlined,
  PlayCircleOutlined,
  SettingOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  RobotOutlined,
} from '@ant-design/icons'
import { useNavigate, useLocation, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { MenuProps } from 'antd'

const { Sider, Content } = Layout

type MenuItem = Required<MenuProps>['items'][number]

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()

  const menuItems: MenuItem[] = [
    {
      key: '/apis',
      icon: <ThunderboltOutlined />,
      label: t('nav.apiLibrary'),
    },
    {
      key: '/test-cases',
      icon: <FileTextOutlined />,
      label: t('nav.testCases'),
    },
    {
      key: '/executions',
      icon: <PlayCircleOutlined />,
      label: t('nav.executions'),
    },
    {
      key: '/agent',
      icon: <RobotOutlined />,
      label: t('nav.agent'),
    },
    {
      key: '/settings',
      icon: <SettingOutlined />,
      label: t('nav.settings'),
    },
  ]

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    navigate(key)
  }

  // Check if running on macOS for traffic light button spacing
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        trigger={null}
        theme="light"
        style={{
          borderRight: '1px solid #f0f0f0',
        }}
      >
        {/* Drag region for macOS traffic light buttons */}
        {isMac && (
          <div
            style={{
              height: 28,
              WebkitAppRegion: 'drag',
              backgroundColor: 'transparent',
            } as React.CSSProperties}
          />
        )}
        <div
          style={{
            height: 52,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderBottom: '1px solid #f0f0f0',
            paddingTop: isMac ? 0 : 12,
          }}
        >
          {collapsed ? (
            <RobotOutlined style={{ fontSize: 24, color: '#1890ff' }} />
          ) : (
            <span style={{ fontSize: 14, fontWeight: 600, color: '#1890ff' }}>
              {t('app.name')}
            </span>
          )}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={handleMenuClick}
          style={{ borderRight: 0 }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            width: '100%',
            padding: '16px',
            textAlign: 'center',
            borderTop: '1px solid #f0f0f0',
          }}
        >
          <span
            onClick={() => setCollapsed(!collapsed)}
            style={{ cursor: 'pointer', color: '#666' }}
          >
            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </span>
        </div>
      </Sider>
      <Layout style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Drag region for macOS - extends across the top of content area */}
        {isMac && (
          <div
            style={{
              height: 28,
              WebkitAppRegion: 'drag',
              backgroundColor: '#f5f5f5',
              flexShrink: 0,
            } as React.CSSProperties}
          />
        )}
        <Content
          style={{
            margin: isMac ? '0 24px 24px 24px' : 24,
            padding: 0,
            background: '#fff',
            borderRadius: 8,
            overflow: 'hidden',
            overscrollBehavior: 'contain',
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            minHeight: 0,
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
