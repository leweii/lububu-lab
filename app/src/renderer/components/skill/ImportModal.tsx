import { useState } from 'react'
import {
  Modal,
  Tabs,
  Upload,
  Input,
  Button,
  Alert,
  Table,
  Tag,
  Typography,
  Space,
  Checkbox,
  message,
} from 'antd'
import { UploadOutlined, FileTextOutlined, CodeOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import type { SkillSkeleton, ParseResult } from '../../../shared/types/skill'

const { TextArea } = Input
const { Text } = Typography

interface ImportModalProps {
  open: boolean
  loading?: boolean
  parseResult?: (ParseResult & { formatName?: string }) | null
  onClose: () => void
  onImportFile: () => void
  onParseContent: (content: string) => Promise<ParseResult & { formatName: string }>
  onParseCurl: (curl: string) => Promise<ParseResult>
  onConfirmImport: (skills: SkillSkeleton[]) => Promise<void>
}

export default function ImportModal({
  open,
  loading,
  parseResult,
  onClose,
  onImportFile,
  onParseContent,
  onParseCurl,
  onConfirmImport,
}: ImportModalProps) {
  const [activeTab, setActiveTab] = useState('file')
  const [textContent, setTextContent] = useState('')
  const [curlContent, setCurlContent] = useState('')
  const [parsing, setParsing] = useState(false)
  const [localResult, setLocalResult] = useState<(ParseResult & { formatName?: string }) | null>(null)
  const [selectedSkills, setSelectedSkills] = useState<SkillSkeleton[]>([])
  const [importing, setImporting] = useState(false)

  const result = parseResult || localResult

  const handleParseText = async () => {
    if (!textContent.trim()) {
      message.warning('请输入API定义内容')
      return
    }
    setParsing(true)
    try {
      const result = await onParseContent(textContent)
      setLocalResult(result)
      setSelectedSkills(result.skills)
    } catch (error) {
      message.error('解析失败')
    } finally {
      setParsing(false)
    }
  }

  const handleParseCurl = async () => {
    if (!curlContent.trim()) {
      message.warning('请输入cURL命令')
      return
    }
    setParsing(true)
    try {
      const result = await onParseCurl(curlContent)
      setLocalResult({ ...result, formatName: 'cURL' })
      setSelectedSkills(result.skills)
    } catch (error) {
      message.error('解析失败')
    } finally {
      setParsing(false)
    }
  }

  const handleConfirm = async () => {
    if (selectedSkills.length === 0) {
      message.warning('请选择要导入的API')
      return
    }
    setImporting(true)
    try {
      await onConfirmImport(selectedSkills)
      message.success(`成功导入 ${selectedSkills.length} 个API`)
      handleClose()
    } catch (error) {
      message.error('导入失败')
    } finally {
      setImporting(false)
    }
  }

  const handleClose = () => {
    setTextContent('')
    setCurlContent('')
    setLocalResult(null)
    setSelectedSkills([])
    onClose()
  }

  // 当parseResult变化时，更新选中状态
  if (parseResult && parseResult !== localResult) {
    setLocalResult(null)
    setSelectedSkills(parseResult.skills)
  }

  const columns: ColumnsType<SkillSkeleton> = [
    {
      title: '方法',
      dataIndex: ['api', 'method'],
      width: 80,
      render: (method: string) => {
        const colors: Record<string, string> = {
          GET: 'green',
          POST: 'blue',
          PUT: 'orange',
          DELETE: 'red',
          PATCH: 'purple',
        }
        return <Tag color={colors[method] || 'default'}>{method}</Tag>
      },
    },
    {
      title: '名称',
      dataIndex: 'name',
      ellipsis: true,
    },
    {
      title: '端点',
      dataIndex: ['api', 'endpoint'],
      ellipsis: true,
      render: (endpoint: string) => <Text code>{endpoint}</Text>,
    },
    {
      title: '分类',
      dataIndex: 'category',
      width: 100,
      render: (category: string | null) => category || '-',
    },
  ]

  const rowSelection = {
    selectedRowKeys: selectedSkills.map((s) => s.name + s.api.endpoint),
    onChange: (_: React.Key[], selectedRows: SkillSkeleton[]) => {
      setSelectedSkills(selectedRows)
    },
  }

  return (
    <Modal
      title="导入API定义"
      open={open}
      onCancel={handleClose}
      width={800}
      footer={
        result && result.skills.length > 0 ? (
          <Space>
            <Text type="secondary">
              已选择 {selectedSkills.length} / {result.skills.length} 个
            </Text>
            <Button onClick={handleClose}>取消</Button>
            <Button
              type="primary"
              onClick={handleConfirm}
              loading={importing}
              disabled={selectedSkills.length === 0}
            >
              导入选中
            </Button>
          </Space>
        ) : null
      }
    >
      {!result ? (
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'file',
              label: (
                <span>
                  <UploadOutlined /> 文件导入
                </span>
              ),
              children: (
                <div style={{ textAlign: 'center', padding: '40px 0' }}>
                  <Button
                    type="primary"
                    icon={<UploadOutlined />}
                    onClick={onImportFile}
                    loading={loading}
                    size="large"
                  >
                    选择文件
                  </Button>
                  <div style={{ marginTop: 16 }}>
                    <Text type="secondary">
                      支持 OpenAPI 3.0、Swagger 2.0、Postman Collection 格式
                    </Text>
                  </div>
                </div>
              ),
            },
            {
              key: 'text',
              label: (
                <span>
                  <FileTextOutlined /> 粘贴内容
                </span>
              ),
              children: (
                <div>
                  <TextArea
                    rows={10}
                    placeholder="粘贴 OpenAPI、Swagger 或 Postman Collection 内容..."
                    value={textContent}
                    onChange={(e) => setTextContent(e.target.value)}
                  />
                  <div style={{ marginTop: 16, textAlign: 'right' }}>
                    <Button
                      type="primary"
                      onClick={handleParseText}
                      loading={parsing}
                      disabled={!textContent.trim()}
                    >
                      解析
                    </Button>
                  </div>
                </div>
              ),
            },
            {
              key: 'curl',
              label: (
                <span>
                  <CodeOutlined /> cURL命令
                </span>
              ),
              children: (
                <div>
                  <TextArea
                    rows={6}
                    placeholder="粘贴 cURL 命令..."
                    value={curlContent}
                    onChange={(e) => setCurlContent(e.target.value)}
                    style={{ fontFamily: 'monospace' }}
                  />
                  <div style={{ marginTop: 16, textAlign: 'right' }}>
                    <Button
                      type="primary"
                      onClick={handleParseCurl}
                      loading={parsing}
                      disabled={!curlContent.trim()}
                    >
                      解析
                    </Button>
                  </div>
                </div>
              ),
            },
          ]}
        />
      ) : (
        <div>
          {result.formatName && (
            <Alert
              message={`检测到格式: ${result.formatName}`}
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}

          {result.errors.length > 0 && (
            <Alert
              message="解析错误"
              description={
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {result.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              }
              type="error"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}

          {result.warnings.length > 0 && (
            <Alert
              message="警告"
              description={
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {result.warnings.map((warn, i) => (
                    <li key={i}>{warn}</li>
                  ))}
                </ul>
              }
              type="warning"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}

          {result.skills.length > 0 ? (
            <Table
              rowSelection={rowSelection}
              columns={columns}
              dataSource={result.skills}
              rowKey={(record) => record.name + record.api.endpoint}
              size="small"
              pagination={false}
              scroll={{ y: 300 }}
            />
          ) : (
            <Alert
              message="未找到可导入的API"
              type="warning"
              showIcon
            />
          )}

          <div style={{ marginTop: 16 }}>
            <Button onClick={() => setLocalResult(null)}>重新选择</Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
