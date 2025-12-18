import { useEffect, useState } from 'react'
import { Card, Form, Input, Select, Button, Space, message, Typography } from 'antd'
import { CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

const { Text } = Typography

export type LLMProvider = 'openai' | 'anthropic' | 'google' | 'ollama'

export interface LLMConfig {
  provider: LLMProvider
  apiKey: string
  model: string
  customEndpoint?: string
  // Google Vertex AI specific
  region?: string
  projectId?: string
  serviceAccountKey?: string
}

const PROVIDER_OPTIONS = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic Claude' },
  { value: 'google', label: 'Google AI (Gemini)' },
  { value: 'ollama', label: 'Ollama (本地)' },
]

export default function LLMConfigPanel() {
  const { t } = useTranslation()
  const [form] = Form.useForm<LLMConfig>()
  const [loading, setLoading] = useState(false)
  const [validating, setValidating] = useState(false)
  const [validationStatus, setValidationStatus] = useState<'success' | 'error' | null>(null)
  const [selectedProvider, setSelectedProvider] = useState<LLMProvider>('openai')

  useEffect(() => {
    loadConfig()
  }, [])

  const loadConfig = async () => {
    try {
      const config = await window.api.settings.get<LLMConfig>('llm_config')
      if (config) {
        form.setFieldsValue(config)
        setSelectedProvider(config.provider)
      }
    } catch (error) {
      console.error('Failed to load LLM config:', error)
    }
  }

  const handleSave = async (values: LLMConfig) => {
    setLoading(true)
    try {
      await window.api.settings.set('llm_config', values)
      message.success(t('settings.saveSuccess'))
    } catch (error) {
      message.error(t('settings.saveFailed'))
      console.error('Failed to save LLM config:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleProviderChange = (provider: LLMProvider) => {
    setSelectedProvider(provider)
    setValidationStatus(null)
    // Set default model for the provider
    const defaultModels: Record<LLMProvider, string> = {
      openai: 'gpt-4o',
      anthropic: 'claude-3-sonnet-20240229',
      google: 'gemini-2.0-flash-001',
      ollama: 'llama2',
    }
    form.setFieldsValue({ model: defaultModels[provider] })
  }

  const handleValidateConnection = async () => {
    const values = form.getFieldsValue()

    // First check format
    if (!values.provider) {
      message.warning('请先选择Provider')
      return
    }

    // For Google (Vertex AI), check required fields
    if (values.provider === 'google') {
      if (!values.projectId) {
        message.warning('请输入Project ID')
        return
      }
      if (!values.region) {
        message.warning('请输入区域 (Location)')
        return
      }
      if (!values.serviceAccountKey) {
        message.warning('请输入Service Account Key')
        return
      }
      // Validate JSON format
      try {
        JSON.parse(values.serviceAccountKey)
      } catch {
        message.error('Service Account Key JSON格式无效')
        return
      }
    } else if (values.provider !== 'ollama') {
      // Other providers need API key
      if (!values.apiKey) {
        message.warning('请先输入API Key')
        return
      }
      if (!validateApiKeyFormat(values.provider, values.apiKey)) {
        setValidationStatus('error')
        message.error('API Key格式无效')
        return
      }
    }

    setValidating(true)
    setValidationStatus(null)

    try {
      // Save the config first so the backend can use it
      await window.api.settings.set('llm_config', {
        provider: values.provider,
        apiKey: values.apiKey,
        model: values.model,
        customEndpoint: values.customEndpoint,
        region: values.region,
        projectId: values.projectId,
        serviceAccountKey: values.serviceAccountKey,
      })

      // Make a real API call to validate
      const result = await window.api.llm.validate()

      if (result.valid) {
        setValidationStatus('success')
        message.success(t('settings.validSuccess'))
      } else {
        setValidationStatus('error')
        message.error(result.error || t('settings.validFailed'))
      }
    } catch (error) {
      setValidationStatus('error')
      message.error(t('settings.validFailed') + ': ' + (error instanceof Error ? error.message : 'Unknown'))
    } finally {
      setValidating(false)
    }
  }

  const validateApiKeyFormat = (provider: LLMProvider, apiKey: string): boolean => {
    switch (provider) {
      case 'openai':
        return apiKey.startsWith('sk-') && apiKey.length > 20
      case 'anthropic':
        return apiKey.startsWith('sk-ant-') && apiKey.length > 20
      case 'google':
        // Google AI Studio keys start with 'AIza' and are ~39 characters
        return apiKey.startsWith('AIza') && apiKey.length >= 35
      case 'ollama':
        return true // Ollama typically doesn't need an API key
      default:
        return apiKey.length > 0
    }
  }

  const getApiKeyPlaceholder = (provider: LLMProvider): string => {
    switch (provider) {
      case 'openai':
        return 'sk-...'
      case 'anthropic':
        return 'sk-ant-...'
      case 'google':
        return 'AIzaSy...'
      case 'ollama':
        return '(Ollama通常不需要API Key)'
      default:
        return '输入API Key'
    }
  }

  const getModelPlaceholder = (provider: LLMProvider): string => {
    switch (provider) {
      case 'openai':
        return 'gpt-4o, gpt-4-turbo, gpt-3.5-turbo'
      case 'anthropic':
        return 'claude-3-opus-20240229, claude-3-sonnet-20240229'
      case 'google':
        return 'gemini-2.5-flash-preview-05-20, gemini-2.0-flash-001, gemini-1.5-pro-002'
      case 'ollama':
        return 'llama2, mistral, codellama'
      default:
        return '输入模型名称'
    }
  }

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSave}
      initialValues={{
        provider: 'openai',
        model: 'gpt-4o',
      }}
    >
      <Card title="LLM Provider配置">
        <Form.Item
          name="provider"
          label="Provider"
          rules={[{ required: true, message: '请选择LLM Provider' }]}
        >
          <Select
            options={PROVIDER_OPTIONS}
            onChange={handleProviderChange}
          />
        </Form.Item>

        {selectedProvider !== 'google' && (
          <Form.Item
            name="apiKey"
            label="API Key"
            rules={[
              {
                required: selectedProvider !== 'ollama',
                message: '请输入API Key',
              },
            ]}
          >
            <Input.Password
              placeholder={getApiKeyPlaceholder(selectedProvider)}
              suffix={
                validationStatus === 'success' ? (
                  <CheckCircleOutlined style={{ color: '#52c41a' }} />
                ) : validationStatus === 'error' ? (
                  <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
                ) : null
              }
            />
          </Form.Item>
        )}

        <Form.Item
          name="model"
          label="模型"
          rules={[{ required: true, message: '请输入模型名称' }]}
        >
          <Input placeholder={getModelPlaceholder(selectedProvider)} />
        </Form.Item>

        {selectedProvider === 'ollama' && (
          <Form.Item
            name="customEndpoint"
            label="Ollama服务地址"
          >
            <Input placeholder="http://localhost:11434" />
          </Form.Item>
        )}

        {selectedProvider === 'google' && (
          <>
            <Form.Item
              name="projectId"
              label="Project ID"
              rules={[{ required: true, message: '请输入Google Cloud项目ID' }]}
              tooltip="Google Cloud项目ID"
            >
              <Input placeholder="your-project-id" />
            </Form.Item>
            <Form.Item
              name="region"
              label="区域 (Location)"
              rules={[{ required: true, message: '请输入区域' }]}
              tooltip="Google Cloud区域，如 us-central1, us-east4, asia-northeast1"
            >
              <Input placeholder="us-central1" />
            </Form.Item>
            <Form.Item
              name="serviceAccountKey"
              label="Service Account Key (JSON)"
              rules={[{ required: true, message: '请输入服务账号密钥' }]}
              tooltip="从Google Cloud Console下载的服务账号JSON密钥"
            >
              <Input.TextArea
                rows={6}
                placeholder='粘贴服务账号JSON密钥内容，例如:
{
  "type": "service_account",
  "project_id": "your-project",
  "private_key": "-----BEGIN PRIVATE KEY-----...",
  "client_email": "xxx@xxx.iam.gserviceaccount.com",
  ...
}'
              />
            </Form.Item>
          </>
        )}

        {(selectedProvider === 'openai' || selectedProvider === 'anthropic') && (
          <Form.Item
            name="customEndpoint"
            label="自定义API地址 (可选)"
            tooltip="用于兼容OpenAI/Claude API的第三方服务"
          >
            <Input placeholder="留空使用官方API地址" />
          </Form.Item>
        )}

        <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
          {selectedProvider === 'google' && (
            <>
              使用 Vertex AI 认证：<br />
              1. 在 Google Cloud Console 创建服务账号<br />
              2. 下载JSON密钥文件并粘贴内容到上方<br />
              3. 确保服务账号有 Vertex AI User 权限
            </>
          )}
          {selectedProvider === 'openai' && 'OpenAI API Key可从 platform.openai.com 获取'}
          {selectedProvider === 'anthropic' && 'Claude API Key可从 console.anthropic.com 获取'}
          {selectedProvider === 'ollama' && '确保Ollama服务已在本地运行'}
        </Text>
      </Card>

      <div style={{ marginTop: 16 }}>
        <Space>
          <Button type="primary" htmlType="submit" loading={loading}>
            {t('common.save')}
          </Button>
          <Button onClick={handleValidateConnection} loading={validating}>
            {t('settings.validate')}
          </Button>
        </Space>
      </div>

    </Form>
  )
}
