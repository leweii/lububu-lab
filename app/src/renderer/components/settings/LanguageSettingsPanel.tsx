import { Card, Radio, Typography, Space, message } from 'antd'
import { useTranslation } from 'react-i18next'
import { supportedLanguages } from '../../i18n'

const { Text, Title } = Typography

export default function LanguageSettingsPanel() {
  const { t, i18n } = useTranslation()

  const handleLanguageChange = (langCode: string) => {
    i18n.changeLanguage(langCode)
    const language = supportedLanguages.find(l => l.code === langCode)
    message.success(t('settings.languageChanged', { language: language?.nativeName || langCode }))
  }

  return (
    <Card>
      <Title level={5} style={{ marginBottom: 16 }}>
        {t('settings.selectLanguage')}
      </Title>

      <Radio.Group
        value={i18n.language?.split('-')[0] || 'en'}
        onChange={(e) => handleLanguageChange(e.target.value)}
      >
        <Space direction="vertical" size="middle">
          {supportedLanguages.map((lang) => (
            <Radio key={lang.code} value={lang.code}>
              <Space>
                <Text strong>{lang.nativeName}</Text>
                <Text type="secondary">({lang.name})</Text>
              </Space>
            </Radio>
          ))}
        </Space>
      </Radio.Group>
    </Card>
  )
}
