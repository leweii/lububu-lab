import { useState, useEffect } from 'react'
import {
  Card,
  Form,
  Input,
  InputNumber,
  Button,
  Space,
  Typography,
  Alert,
  message,
  Collapse,
  Divider,
  Tag,
} from 'antd'
import {
  ThunderboltOutlined,
  CopyOutlined,
  FolderOpenOutlined,
  CheckCircleOutlined,
  MinusCircleOutlined,
  PlusOutlined,
} from '@ant-design/icons'
import type { MCPConfig } from '../../../shared/types'

const { Title, Text, Paragraph } = Typography
const { TextArea } = Input

interface HeaderItem {
  key: string
  value: string
}

export default function MCPConfigPanel() {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [configSnippet, setConfigSnippet] = useState<string | null>(null)
  const [serverPath, setServerPath] = useState<string | null>(null)
  const [toolCount, setToolCount] = useState<number>(0)
  const [skillCount, setSkillCount] = useState<number>(0)

  // 加载配置和 Skill 数量
  useEffect(() => {
    loadConfig()
    loadSkillCount()
  }, [])

  const loadConfig = async () => {
    setLoading(true)
    try {
      const config = await window.api.mcp.getConfig()
      // 转换 headers 对象为数组格式
      const headers: HeaderItem[] = Object.entries(config.headers || {}).map(
        ([key, value]) => ({ key, value })
      )
      form.setFieldsValue({
        baseUrl: config.baseUrl,
        timeout: config.timeout,
        headers: headers.length > 0 ? headers : [{ key: '', value: '' }],
      })
    } catch (error) {
      message.error('加载配置失败')
    } finally {
      setLoading(false)
    }
  }

  const loadSkillCount = async () => {
    try {
      const count = await window.api.skill.count()
      setSkillCount(count)
    } catch (error) {
      console.error('Failed to load skill count:', error)
    }
  }

  const handleSaveConfig = async () => {
    try {
      const values = await form.validateFields()
      // 转换 headers 数组为对象
      const headers: Record<string, string> = {}
      for (const item of values.headers || []) {
        if (item.key && item.value) {
          headers[item.key] = item.value
        }
      }
      await window.api.mcp.saveConfig({
        baseUrl: values.baseUrl,
        timeout: values.timeout,
        headers,
      })
      message.success('配置已保存')
    } catch (error) {
      message.error('保存配置失败')
    }
  }

  const handleGenerate = async () => {
    if (skillCount === 0) {
      message.warning('请先导入 API 定义')
      return
    }

    setGenerating(true)
    try {
      const values = await form.validateFields()
      // 转换 headers
      const headers: Record<string, string> = {}
      for (const item of values.headers || []) {
        if (item.key && item.value) {
          headers[item.key] = item.value
        }
      }

      const result = await window.api.mcp.generate({
        baseUrl: values.baseUrl,
        timeout: values.timeout,
        headers,
      })

      if (result.success) {
        setConfigSnippet(result.configSnippet || null)
        setServerPath(result.serverPath || null)
        setToolCount(result.toolCount || 0)
        message.success(`成功生成 ${result.toolCount} 个 MCP 工具`)
      } else {
        message.error(result.error || '生成失败')
      }
    } catch (error) {
      message.error('生成失败')
    } finally {
      setGenerating(false)
    }
  }

  const handleCopyConfig = () => {
    if (configSnippet) {
      navigator.clipboard.writeText(configSnippet)
      message.success('配置已复制到剪贴板')
    }
  }

  const handleOpenFolder = async () => {
    await window.api.mcp.openServerFolder()
  }

  return (
    <div>
      <Card>
        <Title level={5}>
          <ThunderboltOutlined /> MCP Server 配置
        </Title>
        <Paragraph type="secondary">
          将导入的 API 转换为 MCP 工具，供 Claude Desktop 等 AI 助手调用。
        </Paragraph>

        <Alert
          message={
            <Space>
              当前已有 <Tag color="blue">{skillCount}</Tag> 个 API 可转换为 MCP 工具
            </Space>
          }
          type="info"
          showIcon
          style={{ marginBottom: 24 }}
        />

        <Form
          form={form}
          layout="vertical"
          initialValues={{
            baseUrl: 'http://localhost:3000',
            timeout: 30000,
            headers: [{ key: '', value: '' }],
          }}
        >
          <Form.Item
            name="baseUrl"
            label="Base URL"
            rules={[{ required: true, message: '请输入 Base URL' }]}
            tooltip="API 服务器的基础地址"
          >
            <Input placeholder="https://api.example.com" />
          </Form.Item>

          <Form.Item
            name="timeout"
            label="请求超时 (ms)"
            rules={[{ required: true, message: '请输入超时时间' }]}
          >
            <InputNumber min={1000} max={120000} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item label="默认 Headers">
            <Form.List name="headers">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }) => (
                    <Space
                      key={key}
                      style={{ display: 'flex', marginBottom: 8 }}
                      align="baseline"
                    >
                      <Form.Item {...restField} name={[name, 'key']} noStyle>
                        <Input placeholder="Header Name" style={{ width: 150 }} />
                      </Form.Item>
                      <Form.Item {...restField} name={[name, 'value']} noStyle>
                        <Input placeholder="Header Value" style={{ width: 250 }} />
                      </Form.Item>
                      <MinusCircleOutlined onClick={() => remove(name)} />
                    </Space>
                  ))}
                  <Button
                    type="dashed"
                    onClick={() => add()}
                    block
                    icon={<PlusOutlined />}
                  >
                    添加 Header
                  </Button>
                </>
              )}
            </Form.List>
          </Form.Item>

          <Form.Item>
            <Space>
              <Button onClick={handleSaveConfig} loading={loading}>
                保存配置
              </Button>
              <Button
                type="primary"
                icon={<ThunderboltOutlined />}
                onClick={handleGenerate}
                loading={generating}
                disabled={skillCount === 0}
              >
                生成 MCP Server
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      {configSnippet && (
        <Card style={{ marginTop: 16 }}>
          <Title level={5}>
            <CheckCircleOutlined style={{ color: '#52c41a' }} /> 生成成功
          </Title>

          <Alert
            message={`已生成 ${toolCount} 个 MCP 工具`}
            type="success"
            showIcon
            style={{ marginBottom: 16 }}
          />

          <Divider orientation="left">Claude Desktop 配置</Divider>
          <Paragraph type="secondary">
            将以下配置添加到 Claude Desktop 的配置文件中：
          </Paragraph>
          <ul style={{ fontSize: 12, color: '#666' }}>
            <li>macOS: ~/Library/Application Support/Claude/claude_desktop_config.json</li>
            <li>Windows: %APPDATA%\Claude\claude_desktop_config.json</li>
          </ul>

          <div style={{ position: 'relative' }}>
            <TextArea
              value={configSnippet}
              readOnly
              rows={8}
              style={{ fontFamily: 'monospace', fontSize: 12 }}
            />
            <Button
              type="primary"
              size="small"
              icon={<CopyOutlined />}
              onClick={handleCopyConfig}
              style={{ position: 'absolute', top: 8, right: 8 }}
            >
              复制
            </Button>
          </div>

          <Divider orientation="left">Server 脚本位置</Divider>
          <Space>
            <Text code>{serverPath}</Text>
            <Button
              size="small"
              icon={<FolderOpenOutlined />}
              onClick={handleOpenFolder}
            >
              打开文件夹
            </Button>
          </Space>

          <Divider orientation="left">使用说明</Divider>
          <ol style={{ paddingLeft: 20 }}>
            <li>复制上方配置到 Claude Desktop 配置文件</li>
            <li>重启 Claude Desktop</li>
            <li>在对话中即可使用这些 API 工具</li>
          </ol>
        </Card>
      )}
    </div>
  )
}
