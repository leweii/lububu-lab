import { useState, useEffect, useMemo } from 'react'
import {
  Modal,
  Tabs,
  Input,
  Button,
  Alert,
  Table,
  Tag,
  Typography,
  Space,
  message,
} from 'antd'
import { UploadOutlined, FileTextOutlined, CodeOutlined, SearchOutlined } from '@ant-design/icons'
import type { ApiSchemaNames } from '../../../shared/types/api'
import { useTranslation } from 'react-i18next'
import type { ColumnsType } from 'antd/es/table'
import type { ApiSkeleton, ParseResult } from '../../../shared/types/api'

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
  onConfirmImport: (apis: ApiSkeleton[]) => Promise<void>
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
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState('file')
  const [textContent, setTextContent] = useState('')
  const [curlContent, setCurlContent] = useState('')
  const [parsing, setParsing] = useState(false)
  const [localResult, setLocalResult] = useState<(ParseResult & { formatName?: string }) | null>(null)
  const [selectedApis, setSelectedApis] = useState<ApiSkeleton[]>([])
  const [importing, setImporting] = useState(false)
  const [searchText, setSearchText] = useState('')

  const result = parseResult || localResult

  // Filter APIs by search text (name, endpoint, method)
  const filteredApis = useMemo(() => {
    if (!result?.apis || !searchText.trim()) {
      return result?.apis || []
    }
    const search = searchText.toLowerCase()
    return result.apis.filter((api) => {
      const name = api.name?.toLowerCase() || ''
      const endpoint = api.api?.endpoint?.toLowerCase() || ''
      const method = api.api?.method?.toLowerCase() || ''
      return name.includes(search) || endpoint.includes(search) || method.includes(search)
    })
  }, [result?.apis, searchText])

  const handleParseText = async () => {
    if (!textContent.trim()) {
      message.warning(t('import.enterContent'))
      return
    }
    setParsing(true)
    try {
      const result = await onParseContent(textContent)
      setLocalResult(result)
      setSelectedApis(result.apis || [])
    } catch (error) {
      message.error(t('import.parseFailed'))
    } finally {
      setParsing(false)
    }
  }

  const handleParseCurl = async () => {
    if (!curlContent.trim()) {
      message.warning(t('import.enterCurl'))
      return
    }
    setParsing(true)
    try {
      const result = await onParseCurl(curlContent)
      setLocalResult({ ...result, formatName: 'cURL' })
      setSelectedApis(result.apis || [])
    } catch (error) {
      message.error(t('import.parseFailed'))
    } finally {
      setParsing(false)
    }
  }

  const handleConfirm = async () => {
    if (!selectedApis || selectedApis.length === 0) {
      message.warning(t('import.selectApis'))
      return
    }
    setImporting(true)
    try {
      await onConfirmImport(selectedApis)
      message.success(t('import.importSuccess', { count: selectedApis.length }))
      handleClose()
    } catch (error) {
      message.error(t('import.importFailed'))
    } finally {
      setImporting(false)
    }
  }

  const handleClose = () => {
    setTextContent('')
    setCurlContent('')
    setLocalResult(null)
    setSelectedApis([])
    setSearchText('')
    onClose()
  }

  // Update selection when parseResult changes
  useEffect(() => {
    if (parseResult) {
      setLocalResult(null)
      setSelectedApis(parseResult.apis || [])
    }
  }, [parseResult])

  const columns: ColumnsType<ApiSkeleton> = [
    {
      title: t('api.method'),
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
      title: t('common.name'),
      dataIndex: 'name',
      ellipsis: true,
    },
    {
      title: t('api.endpoint'),
      dataIndex: ['api', 'endpoint'],
      ellipsis: true,
      render: (endpoint: string) => <Text code>{endpoint}</Text>,
    },
    {
      title: t('api.category'),
      dataIndex: 'category',
      width: 100,
      render: (category: string | null) => category || '-',
    },
    {
      title: t('api.requestType', 'Request'),
      dataIndex: 'schemaNames',
      width: 150,
      ellipsis: true,
      render: (schemaNames: ApiSchemaNames | undefined) => {
        const requestName = schemaNames?.request
        return requestName ? (
          <Text code style={{ fontSize: 11 }}>{requestName}</Text>
        ) : '-'
      },
    },
    {
      title: t('api.responseType', 'Response'),
      dataIndex: 'schemaNames',
      width: 150,
      ellipsis: true,
      render: (schemaNames: ApiSchemaNames | undefined) => {
        // Get the first success response (200, 201, etc.)
        const responses = schemaNames?.responses
        if (!responses) return '-'
        const successCode = Object.keys(responses).find(code => code.startsWith('2'))
        const responseName = successCode ? responses[successCode] : Object.values(responses)[0]
        return responseName ? (
          <Text code style={{ fontSize: 11 }}>{responseName}</Text>
        ) : '-'
      },
    },
  ]

  const rowSelection = {
    selectedRowKeys: (selectedApis || []).map((s) => s.name + s.api.endpoint),
    onChange: (_: React.Key[], selectedRows: ApiSkeleton[]) => {
      setSelectedApis(selectedRows)
    },
  }

  return (
    <Modal
      title={t('import.title')}
      open={open}
      onCancel={handleClose}
      width={1000}
      footer={
        result && result.apis && result.apis.length > 0 ? (
          <Space>
            <Text type="secondary">
              {t('import.selected', { selected: (selectedApis || []).length, total: result.apis.length })}
            </Text>
            <Button onClick={handleClose}>{t('common.cancel')}</Button>
            <Button
              type="primary"
              onClick={handleConfirm}
              loading={importing}
              disabled={!selectedApis || selectedApis.length === 0}
            >
              {t('import.importSelected')}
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
                  <UploadOutlined /> {t('import.fileImport')}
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
                    {t('import.selectFile')}
                  </Button>
                  <div style={{ marginTop: 16 }}>
                    <Text type="secondary">
                      {t('import.supportedFormats')}
                    </Text>
                  </div>
                </div>
              ),
            },
            {
              key: 'text',
              label: (
                <span>
                  <FileTextOutlined /> {t('import.pasteContent')}
                </span>
              ),
              children: (
                <div>
                  <TextArea
                    rows={10}
                    placeholder={t('import.pasteOpenapi')}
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
                      {t('import.parse')}
                    </Button>
                  </div>
                </div>
              ),
            },
            {
              key: 'curl',
              label: (
                <span>
                  <CodeOutlined /> {t('import.curlCommand')}
                </span>
              ),
              children: (
                <div>
                  <TextArea
                    rows={6}
                    placeholder={t('import.pasteCurl')}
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
                      {t('import.parse')}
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
              message={t('import.detectedFormat', { format: result.formatName })}
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}

          {result.errors && result.errors.length > 0 && (
            <Alert
              message={t('import.parseErrors')}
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

          {result.warnings && result.warnings.length > 0 && (
            <Alert
              message={t('import.warnings')}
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

          {result.apis && result.apis.length > 0 ? (
            <>
              <Input
                placeholder={t('import.searchApis')}
                prefix={<SearchOutlined />}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                allowClear
                style={{ marginBottom: 12 }}
              />
              <Table
                rowSelection={rowSelection}
                columns={columns}
                dataSource={filteredApis}
                rowKey={(record) => record.name + record.api.endpoint}
                size="small"
                pagination={false}
                scroll={{ y: 300 }}
              />
            </>
          ) : (
            <Alert
              message={t('import.noApisFound')}
              type="warning"
              showIcon
            />
          )}

          <div style={{ marginTop: 16 }}>
            <Button onClick={() => setLocalResult(null)}>{t('import.reselect')}</Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
