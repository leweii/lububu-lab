import { Typography, Tabs } from 'antd'
import { ThunderboltOutlined, RobotOutlined, ApiOutlined, GlobalOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { MCPConfigPanel } from '../components/mcp'
import { LLMConfigPanel, TargetSystemPanel, LanguageSettingsPanel } from '../components/settings'

const { Title } = Typography

export default function SettingsPage() {
  const { t } = useTranslation()

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>{t('settings.title')}</Title>

      <Tabs
        defaultActiveKey="llm"
        items={[
          {
            key: 'llm',
            label: (
              <span>
                <RobotOutlined />
                {t('settings.llmConfig')}
              </span>
            ),
            children: <LLMConfigPanel />,
          },
          {
            key: 'target',
            label: (
              <span>
                <ApiOutlined />
                {t('settings.targetSystem')}
              </span>
            ),
            children: <TargetSystemPanel />,
          },
          {
            key: 'mcp',
            label: (
              <span>
                <ThunderboltOutlined />
                {t('settings.mcpConfig')}
              </span>
            ),
            children: <MCPConfigPanel />,
          },
          {
            key: 'language',
            label: (
              <span>
                <GlobalOutlined />
                {t('settings.language')}
              </span>
            ),
            children: <LanguageSettingsPanel />,
          },
        ]}
      />
    </div>
  )
}
