import { useState } from 'react'
import {
  Drawer,
  Form,
  Input,
  Button,
  Space,
  Typography,
  Descriptions,
  Tag,
  Alert,
  Collapse,
  Spin,
} from 'antd'
import { PlayCircleOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { ApiDefinition } from '../../../shared/types/api'

const { Text, Paragraph } = Typography
const { TextArea } = Input

interface TestResult {
  success: boolean
  response?: {
    status: number
    statusText: string
    body: string
    duration: number
  }
  error?: string
}

interface ApiTestPanelProps {
  open: boolean
  api: ApiDefinition | null
  onClose: () => void
}

export default function ApiTestPanel({ open, api, onClose }: ApiTestPanelProps) {
  const { t } = useTranslation()
  const [form] = Form.useForm()
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<TestResult | null>(null)

  const handleTest = async () => {
    if (!api) return

    try {
      const values = await form.validateFields()
      setTesting(true)
      setResult(null)

      // Get baseUrl from settings
      const targetConfig = await window.api.settings.get('target_system_config') as { baseUrl?: string } | null
      const baseUrl = targetConfig?.baseUrl || 'http://localhost:3000'

      const response = await window.api.api.test({
        baseUrl,
        method: api.api.method,
        endpoint: api.api.endpoint,
        headers: api.api.headers,
        body: values.body,
      })

      setResult(response)
    } catch (error) {
      if (error instanceof Error) {
        setResult({ success: false, error: error.message })
      }
    } finally {
      setTesting(false)
    }
  }

  const handleClose = () => {
    form.resetFields()
    setResult(null)
    onClose()
  }

  const methodColors: Record<string, string> = {
    GET: 'green',
    POST: 'blue',
    PUT: 'orange',
    DELETE: 'red',
    PATCH: 'purple',
    HEAD: 'default',
    OPTIONS: 'default',
  }

  return (
    <Drawer
      title={t('testPanel.title')}
      open={open}
      onClose={handleClose}
      width={500}
      extra={
        <Button
          type="primary"
          icon={<PlayCircleOutlined />}
          onClick={handleTest}
          loading={testing}
        >
          {t('testPanel.sendRequest')}
        </Button>
      }
    >
      {api && (
        <div>
          <Descriptions column={1} size="small" style={{ marginBottom: 24 }}>
            <Descriptions.Item label={t('common.name')}>{api.name}</Descriptions.Item>
            <Descriptions.Item label={t('api.method')}>
              <Tag color={methodColors[api.api.method]}>{api.api.method}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label={t('api.endpoint')}>
              <Text code>{api.api.endpoint}</Text>
            </Descriptions.Item>
            {api.description && (
              <Descriptions.Item label={t('common.description')}>
                <Paragraph ellipsis={{ rows: 2 }} style={{ margin: 0 }}>
                  {api.description}
                </Paragraph>
              </Descriptions.Item>
            )}
          </Descriptions>

          <Form
            form={form}
            layout="vertical"
          >
            {api.parameters.length > 0 && (
              <Collapse
                items={[
                  {
                    key: 'params',
                    label: `${t('api.parameters')} (${api.parameters.length})`,
                    children: (
                      <div>
                        {api.parameters.map((param) => (
                          <Form.Item
                            key={param.name}
                            name={['params', param.name]}
                            label={
                              <Space>
                                {param.name}
                                {param.required && <Tag color="red">{t('common.required')}</Tag>}
                                <Tag>{param.in}</Tag>
                              </Space>
                            }
                            rules={[
                              {
                                required: param.required,
                                message: `${param.name} ${t('common.required').toLowerCase()}`,
                              },
                            ]}
                          >
                            <Input placeholder={param.description || param.name} />
                          </Form.Item>
                        ))}
                      </div>
                    ),
                  },
                ]}
                style={{ marginBottom: 16 }}
              />
            )}

            {['POST', 'PUT', 'PATCH'].includes(api.api.method) && (
              <Form.Item name="body" label={t('testPanel.requestBody')}>
                <TextArea
                  rows={6}
                  placeholder='{"key": "value"}'
                  style={{ fontFamily: 'monospace' }}
                />
              </Form.Item>
            )}
          </Form>

          {testing && (
            <div style={{ textAlign: 'center', padding: 20 }}>
              <Spin tip={t('testPanel.requesting')} />
            </div>
          )}

          {result && (
            <div style={{ marginTop: 24 }}>
              {result.success ? (
                <Alert
                  message={
                    <Space>
                      <CheckCircleOutlined />
                      {t('testPanel.requestSuccess')}
                      <Tag color="green">{result.response?.status}</Tag>
                      <Text type="secondary">{result.response?.duration}ms</Text>
                    </Space>
                  }
                  type="success"
                  style={{ marginBottom: 16 }}
                />
              ) : (
                <Alert
                  message={
                    <Space>
                      <CloseCircleOutlined />
                      {t('testPanel.requestFailed')}
                    </Space>
                  }
                  description={result.error}
                  type="error"
                  style={{ marginBottom: 16 }}
                />
              )}

              {result.response && (
                <Collapse
                  defaultActiveKey={['response']}
                  items={[
                    {
                      key: 'response',
                      label: t('testPanel.responseBody'),
                      children: (
                        <pre
                          style={{
                            margin: 0,
                            padding: 12,
                            backgroundColor: '#f5f5f5',
                            borderRadius: 4,
                            overflow: 'auto',
                            maxHeight: 300,
                            fontSize: 12,
                          }}
                        >
                          {(() => {
                            try {
                              return JSON.stringify(
                                JSON.parse(result.response!.body),
                                null,
                                2
                              )
                            } catch {
                              return result.response!.body
                            }
                          })()}
                        </pre>
                      ),
                    },
                  ]}
                />
              )}
            </div>
          )}
        </div>
      )}
    </Drawer>
  )
}
