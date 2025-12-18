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
import type { SkillDefinition } from '../../../shared/types/skill'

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

interface SkillTestPanelProps {
  open: boolean
  skill: SkillDefinition | null
  onClose: () => void
}

export default function SkillTestPanel({ open, skill, onClose }: SkillTestPanelProps) {
  const [form] = Form.useForm()
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<TestResult | null>(null)

  const handleTest = async () => {
    if (!skill) return

    try {
      const values = await form.validateFields()
      setTesting(true)
      setResult(null)

      // Get baseUrl from settings
      const targetConfig = await window.api.settings.get('target_system_config') as { baseUrl?: string } | null
      const baseUrl = targetConfig?.baseUrl || 'http://localhost:3000'

      const response = await window.api.skill.test({
        baseUrl,
        method: skill.api.method,
        endpoint: skill.api.endpoint,
        headers: skill.api.headers,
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
      title="测试API"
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
          发送请求
        </Button>
      }
    >
      {skill && (
        <div>
          <Descriptions column={1} size="small" style={{ marginBottom: 24 }}>
            <Descriptions.Item label="名称">{skill.name}</Descriptions.Item>
            <Descriptions.Item label="方法">
              <Tag color={methodColors[skill.api.method]}>{skill.api.method}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="端点">
              <Text code>{skill.api.endpoint}</Text>
            </Descriptions.Item>
            {skill.description && (
              <Descriptions.Item label="描述">
                <Paragraph ellipsis={{ rows: 2 }} style={{ margin: 0 }}>
                  {skill.description}
                </Paragraph>
              </Descriptions.Item>
            )}
          </Descriptions>

          <Form
            form={form}
            layout="vertical"
          >
            {skill.parameters.length > 0 && (
              <Collapse
                items={[
                  {
                    key: 'params',
                    label: `参数 (${skill.parameters.length})`,
                    children: (
                      <div>
                        {skill.parameters.map((param) => (
                          <Form.Item
                            key={param.name}
                            name={['params', param.name]}
                            label={
                              <Space>
                                {param.name}
                                {param.required && <Tag color="red">必填</Tag>}
                                <Tag>{param.in}</Tag>
                              </Space>
                            }
                            rules={[
                              {
                                required: param.required,
                                message: `请输入 ${param.name}`,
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

            {['POST', 'PUT', 'PATCH'].includes(skill.api.method) && (
              <Form.Item name="body" label="Request Body">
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
              <Spin tip="请求中..." />
            </div>
          )}

          {result && (
            <div style={{ marginTop: 24 }}>
              {result.success ? (
                <Alert
                  message={
                    <Space>
                      <CheckCircleOutlined />
                      请求成功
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
                      请求失败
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
                      label: '响应内容',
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
