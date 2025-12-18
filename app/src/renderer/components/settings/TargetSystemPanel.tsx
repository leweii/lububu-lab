import { useEffect, useState } from 'react'
import { Card, Form, Input, Button, Space, message, Typography, Tag } from 'antd'
import { CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

const { Text } = Typography
const { TextArea } = Input

export interface TargetSystemConfig {
  baseUrl: string
  defaultHeaders?: string // JSON string of headers
  timeout?: number
}

export default function TargetSystemPanel() {
  const { t } = useTranslation()
  const [form] = Form.useForm<TargetSystemConfig>()
  const [loading, setLoading] = useState(false)
  const [testing, setTesting] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<'success' | 'error' | null>(null)

  useEffect(() => {
    loadConfig()
  }, [])

  const loadConfig = async () => {
    try {
      // Try to load from new config first
      let config = await window.api.settings.get<TargetSystemConfig>('target_system_config')

      // Migration: if new config doesn't exist, try to migrate from old app_settings
      if (!config) {
        const oldSettings = await window.api.settings.get<{ baseUrl?: string }>('app_settings')
        if (oldSettings?.baseUrl) {
          config = {
            baseUrl: oldSettings.baseUrl,
            timeout: 30000,
          }
          // Save migrated config
          await window.api.settings.set('target_system_config', config)
        }
      }

      if (config) {
        form.setFieldsValue(config)
      }
    } catch (error) {
      console.error('Failed to load target system config:', error)
    }
  }

  const handleSave = async (values: TargetSystemConfig) => {
    setLoading(true)
    try {
      // Validate headers JSON if provided
      if (values.defaultHeaders) {
        try {
          JSON.parse(values.defaultHeaders)
        } catch {
          message.error(t('common.error'))
          setLoading(false)
          return
        }
      }

      await window.api.settings.set('target_system_config', values)
      message.success(t('settings.saveSuccess'))
    } catch (error) {
      message.error(t('settings.saveFailed'))
      console.error('Failed to save target system config:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTestConnection = async () => {
    const values = form.getFieldsValue()
    if (!values.baseUrl) {
      message.warning(t('settings.baseUrl'))
      return
    }

    setTesting(true)
    setConnectionStatus(null)

    try {
      // Try to make a simple request to the base URL
      const response = await fetch(values.baseUrl, {
        method: 'HEAD',
        mode: 'no-cors', // To avoid CORS issues in testing
      })

      // In no-cors mode, we can't access the response status
      // but if it doesn't throw, it means the URL is reachable
      setConnectionStatus('success')
      message.success(t('settings.validSuccess'))
    } catch (error) {
      // Try with GET as fallback
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 5000)

        await fetch(values.baseUrl, {
          method: 'GET',
          signal: controller.signal,
        })

        clearTimeout(timeoutId)
        setConnectionStatus('success')
        message.success(t('settings.validSuccess'))
      } catch {
        setConnectionStatus('error')
        message.error(t('settings.validFailed'))
      }
    } finally {
      setTesting(false)
    }
  }

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSave}
      initialValues={{
        timeout: 30000,
      }}
    >
      <Card
        title={t('settings.targetSystem')}
        extra={
          connectionStatus === 'success' ? (
            <Tag color="success" icon={<CheckCircleOutlined />}>{t('common.success')}</Tag>
          ) : connectionStatus === 'error' ? (
            <Tag color="error" icon={<CloseCircleOutlined />}>{t('common.error')}</Tag>
          ) : null
        }
      >
        <Form.Item
          name="baseUrl"
          label="Base URL"
          rules={[
            { required: true, message: '请输入目标系统的Base URL' },
            { type: 'url', message: '请输入有效的URL' },
          ]}
          extra="API请求的基础URL，例如: https://api.example.com"
        >
          <Input placeholder="https://api.example.com" />
        </Form.Item>

        <Form.Item
          name="defaultHeaders"
          label="默认Headers (JSON)"
          extra="可选，每个请求都会带上这些Headers"
        >
          <TextArea
            rows={4}
            placeholder={`{
  "Content-Type": "application/json",
  "X-Custom-Header": "value"
}`}
          />
        </Form.Item>

        <Form.Item
          name="timeout"
          label="请求超时 (毫秒)"
        >
          <Input type="number" placeholder="30000" style={{ width: 200 }} />
        </Form.Item>

        <Text type="secondary">
          更多高级配置（如代理、SSL证书）请在环境管理中设置
        </Text>
      </Card>

      <div style={{ marginTop: 16 }}>
        <Space>
          <Button type="primary" htmlType="submit" loading={loading}>
            {t('common.save')}
          </Button>
          <Button
            onClick={handleTestConnection}
            loading={testing}
            icon={testing ? <LoadingOutlined /> : undefined}
          >
            {t('settings.validate')}
          </Button>
        </Space>
      </div>
    </Form>
  )
}
