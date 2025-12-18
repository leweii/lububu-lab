import { useState, useEffect } from 'react'
import {
  Modal,
  Form,
  Input,
  Select,
  Button,
  Table,
  Space,
  message,
  Tabs,
  Checkbox,
  Tag,
  Typography,
  Empty,
} from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { ColumnsType } from 'antd/es/table'
import type {
  ApiDefinition,
  ApiParameter,
  HttpMethod,
  ParameterLocation,
  ParameterType,
} from '../../../shared/types/api'

const { TextArea } = Input
const { Text } = Typography

interface ApiEditorModalProps {
  open: boolean
  api: ApiDefinition | null
  categories: string[]
  onClose: () => void
  onSave: (id: string, updates: Partial<ApiDefinition>) => Promise<boolean>
}

const HTTP_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS']
const PARAM_LOCATIONS: ParameterLocation[] = ['path', 'query', 'header', 'body']
const PARAM_TYPES: ParameterType[] = ['string', 'number', 'boolean', 'object', 'array']

export default function ApiEditorModal({
  open,
  api,
  categories,
  onClose,
  onSave,
}: ApiEditorModalProps) {
  const { t } = useTranslation()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)
  const [parameters, setParameters] = useState<ApiParameter[]>([])

  // Reset form when API changes
  useEffect(() => {
    if (api && open) {
      form.setFieldsValue({
        name: api.name,
        description: api.description,
        category: api.category,
        method: api.api.method,
        endpoint: api.api.endpoint,
        headers: api.api.headers ? JSON.stringify(api.api.headers, null, 2) : '',
        successCodes: api.response.successCodes.join(', '),
        keyFields: api.response.keyFields.join(', '),
      })
      setParameters([...api.parameters])
    }
  }, [api, open, form])

  const handleSave = async () => {
    try {
      const values = await form.validateFields()

      if (!api) return

      setSaving(true)

      // Parse headers JSON
      let headers: Record<string, string> | undefined
      if (values.headers?.trim()) {
        try {
          headers = JSON.parse(values.headers)
        } catch {
          message.error('Headers must be valid JSON')
          setSaving(false)
          return
        }
      }

      // Parse success codes
      const successCodes = values.successCodes
        ? values.successCodes.split(',').map((s: string) => parseInt(s.trim(), 10)).filter((n: number) => !isNaN(n))
        : []

      // Parse key fields
      const keyFields = values.keyFields
        ? values.keyFields.split(',').map((s: string) => s.trim()).filter(Boolean)
        : []

      const updates: Partial<ApiDefinition> = {
        name: values.name,
        description: values.description || '',
        category: values.category || null,
        api: {
          method: values.method,
          endpoint: values.endpoint,
          ...(headers && { headers }),
        },
        parameters,
        response: {
          successCodes,
          keyFields,
        },
      }

      const success = await onSave(api.id, updates)
      if (success) {
        message.success(t('apiEditor.saveSuccess'))
        onClose()
      } else {
        message.error(t('apiEditor.saveFailed'))
      }
    } catch (error) {
      // Form validation failed
      console.error('Validation failed:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleAddParameter = () => {
    const newParam: ApiParameter = {
      name: '',
      type: 'string',
      required: false,
      description: '',
      in: 'query',
    }
    setParameters([...parameters, newParam])
  }

  const handleDeleteParameter = (index: number) => {
    setParameters(parameters.filter((_, i) => i !== index))
  }

  const handleParameterChange = (index: number, field: keyof ApiParameter, value: unknown) => {
    const newParams = [...parameters]
    newParams[index] = { ...newParams[index], [field]: value }
    setParameters(newParams)
  }

  const parameterColumns: ColumnsType<ApiParameter> = [
    {
      title: t('apiEditor.paramName'),
      dataIndex: 'name',
      width: 120,
      render: (_, record, index) => (
        <Input
          size="small"
          value={record.name}
          onChange={(e) => handleParameterChange(index, 'name', e.target.value)}
          placeholder="name"
        />
      ),
    },
    {
      title: t('apiEditor.paramType'),
      dataIndex: 'type',
      width: 100,
      render: (_, record, index) => (
        <Select
          size="small"
          value={record.type}
          onChange={(value) => handleParameterChange(index, 'type', value)}
          style={{ width: '100%' }}
        >
          {PARAM_TYPES.map((type) => (
            <Select.Option key={type} value={type}>
              {type}
            </Select.Option>
          ))}
        </Select>
      ),
    },
    {
      title: t('apiEditor.paramLocation'),
      dataIndex: 'in',
      width: 90,
      render: (_, record, index) => (
        <Select
          size="small"
          value={record.in}
          onChange={(value) => handleParameterChange(index, 'in', value)}
          style={{ width: '100%' }}
        >
          {PARAM_LOCATIONS.map((loc) => (
            <Select.Option key={loc} value={loc}>
              {loc}
            </Select.Option>
          ))}
        </Select>
      ),
    },
    {
      title: t('apiEditor.paramRequired'),
      dataIndex: 'required',
      width: 60,
      align: 'center',
      render: (_, record, index) => (
        <Checkbox
          checked={record.required}
          onChange={(e) => handleParameterChange(index, 'required', e.target.checked)}
        />
      ),
    },
    {
      title: t('apiEditor.paramDescription'),
      dataIndex: 'description',
      render: (_, record, index) => (
        <Input
          size="small"
          value={record.description}
          onChange={(e) => handleParameterChange(index, 'description', e.target.value)}
          placeholder={t('apiEditor.paramDescription')}
        />
      ),
    },
    {
      title: '',
      width: 40,
      render: (_, __, index) => (
        <Button
          type="text"
          size="small"
          danger
          icon={<DeleteOutlined />}
          onClick={() => handleDeleteParameter(index)}
        />
      ),
    },
  ]

  const tabItems = [
    {
      key: 'basic',
      label: t('apiEditor.basicInfo'),
      children: (
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Form.Item
            name="name"
            label={t('apiEditor.name')}
            rules={[{ required: true, message: t('apiEditor.nameRequired') }]}
          >
            <Input placeholder={t('apiEditor.namePlaceholder')} />
          </Form.Item>
          <Form.Item name="description" label={t('apiEditor.description')}>
            <TextArea rows={3} placeholder={t('apiEditor.descriptionPlaceholder')} />
          </Form.Item>
          <Form.Item name="category" label={t('apiEditor.category')}>
            <Select
              allowClear
              placeholder={t('apiEditor.categoryPlaceholder')}
              options={categories.map((c) => ({ label: c, value: c }))}
              showSearch
              mode="tags"
              maxCount={1}
            />
          </Form.Item>
        </Space>
      ),
    },
    {
      key: 'api',
      label: t('apiEditor.apiConfig'),
      children: (
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Form.Item name="method" label={t('apiEditor.method')}>
            <Select style={{ width: 120 }}>
              {HTTP_METHODS.map((method) => {
                const colors: Record<string, string> = {
                  GET: 'green',
                  POST: 'blue',
                  PUT: 'orange',
                  DELETE: 'red',
                  PATCH: 'purple',
                  HEAD: 'cyan',
                  OPTIONS: 'default',
                }
                return (
                  <Select.Option key={method} value={method}>
                    <Tag color={colors[method]}>{method}</Tag>
                  </Select.Option>
                )
              })}
            </Select>
          </Form.Item>
          <Form.Item
            name="endpoint"
            label={t('apiEditor.endpoint')}
            rules={[{ required: true, message: t('apiEditor.endpointRequired') }]}
          >
            <Input placeholder={t('apiEditor.endpointPlaceholder')} style={{ fontFamily: 'monospace' }} />
          </Form.Item>
          <Form.Item name="headers" label={t('apiEditor.headers')}>
            <TextArea
              rows={4}
              placeholder={t('apiEditor.headersPlaceholder')}
              style={{ fontFamily: 'monospace' }}
            />
          </Form.Item>
        </Space>
      ),
    },
    {
      key: 'parameters',
      label: t('apiEditor.parametersConfig'),
      children: (
        <div>
          <div style={{ marginBottom: 12 }}>
            <Button type="dashed" icon={<PlusOutlined />} onClick={handleAddParameter}>
              {t('apiEditor.addParameter')}
            </Button>
          </div>
          <Table
            columns={parameterColumns}
            dataSource={parameters}
            rowKey={(_, index) => `param-${index}`}
            size="small"
            pagination={false}
            scroll={{ y: 200 }}
          />
        </div>
      ),
    },
    {
      key: 'response',
      label: t('apiEditor.responseConfig'),
      children: (
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Form.Item name="successCodes" label={t('apiEditor.successCodes')}>
            <Input placeholder={t('apiEditor.successCodesPlaceholder')} />
          </Form.Item>
          <Form.Item name="keyFields" label={t('apiEditor.keyFields')}>
            <Input placeholder={t('apiEditor.keyFieldsPlaceholder')} />
          </Form.Item>
        </Space>
      ),
    },
    {
      key: 'schema',
      label: t('apiEditor.schemaTab', 'Schema'),
      children: (
        <div>
          <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
            {t('apiEditor.schemaReadOnlyNote', 'Schemas are captured from OpenAPI imports and are read-only.')}
          </Text>
          {!api?.schemas?.request && (!api?.schemas?.responses || Object.keys(api.schemas.responses).length === 0) ? (
            <Empty description={t('api.noSchemas', 'No schemas available')} />
          ) : (
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              {api?.schemas?.request && (
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 8 }}>
                    {t('api.requestSchema', 'Request Schema')}
                    {api.schemaNames?.request && (
                      <Text code style={{ marginLeft: 8 }}>{api.schemaNames.request}</Text>
                    )}
                  </Text>
                  <pre
                    style={{
                      backgroundColor: '#f5f5f5',
                      padding: 12,
                      borderRadius: 6,
                      overflow: 'auto',
                      maxHeight: 200,
                      fontSize: 11,
                      fontFamily: 'Monaco, Menlo, Consolas, monospace',
                      margin: 0,
                    }}
                  >
                    {JSON.stringify(api.schemas.request, null, 2)}
                  </pre>
                </div>
              )}
              {api?.schemas?.responses && Object.entries(api.schemas.responses).map(([code, schema]) => (
                <div key={code}>
                  <Text strong style={{ display: 'block', marginBottom: 8 }}>
                    {t('api.responseSchema', 'Response Schema')} ({code})
                    {api.schemaNames?.responses?.[code] && (
                      <Text code style={{ marginLeft: 8 }}>{api.schemaNames.responses[code]}</Text>
                    )}
                  </Text>
                  <pre
                    style={{
                      backgroundColor: '#f5f5f5',
                      padding: 12,
                      borderRadius: 6,
                      overflow: 'auto',
                      maxHeight: 200,
                      fontSize: 11,
                      fontFamily: 'Monaco, Menlo, Consolas, monospace',
                      margin: 0,
                    }}
                  >
                    {JSON.stringify(schema, null, 2)}
                  </pre>
                </div>
              ))}
            </Space>
          )}
        </div>
      ),
    },
  ]

  return (
    <Modal
      title={t('apiEditor.title')}
      open={open}
      onCancel={onClose}
      width={700}
      footer={
        <Space>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="primary" onClick={handleSave} loading={saving}>
            {t('common.save')}
          </Button>
        </Space>
      }
      destroyOnClose
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Tabs items={tabItems} />
      </Form>
    </Modal>
  )
}
