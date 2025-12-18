import { useState } from 'react'
import { Drawer, Descriptions, Tag, Typography, Table, Space, Button, Empty } from 'antd'
import { EditOutlined, PlayCircleOutlined, ExperimentOutlined, EyeOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { ColumnsType } from 'antd/es/table'
import type { ApiDefinition, ApiParameter } from '../../../shared/types/api'
import SchemaViewerModal from './SchemaViewerModal'

const { Text, Paragraph } = Typography

interface ApiDetailPanelProps {
  api: ApiDefinition | null
  onClose: () => void
  onEdit?: (api: ApiDefinition) => void
  onTest?: (api: ApiDefinition) => void
  onGenerateTests?: (api: ApiDefinition) => void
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

export default function ApiDetailPanel({
  api,
  onClose,
  onEdit,
  onTest,
  onGenerateTests,
}: ApiDetailPanelProps) {
  const { t } = useTranslation()
  const [schemaViewerOpen, setSchemaViewerOpen] = useState(false)

  const paramColumns: ColumnsType<ApiParameter> = [
    {
      title: t('common.name'),
      dataIndex: 'name',
      width: 120,
    },
    {
      title: 'Type',
      dataIndex: 'type',
      width: 80,
      render: (type) => <Tag>{type}</Tag>,
    },
    {
      title: 'Location',
      dataIndex: 'in',
      width: 80,
      render: (loc) => <Tag color="blue">{loc}</Tag>,
    },
    {
      title: t('common.required'),
      dataIndex: 'required',
      width: 60,
      render: (required) =>
        required ? <Tag color="red">{t('common.yes')}</Tag> : <Tag>{t('common.no')}</Tag>,
    },
    {
      title: t('common.description'),
      dataIndex: 'description',
      ellipsis: true,
    },
  ]

  return (
    <Drawer
      title={t('api.details')}
      open={!!api}
      onClose={onClose}
      width={800}
      extra={
        api && (
          <Space>
            <Button type="primary" style={{ backgroundColor: '#722ed1' }} icon={<ExperimentOutlined />} onClick={() => onGenerateTests?.(api)}>
              {t('caseGenerator.title')}
            </Button>
            <Button icon={<PlayCircleOutlined />} onClick={() => onTest?.(api)}>
              {t('common.test')}
            </Button>
            <Button type="primary" icon={<EditOutlined />} onClick={() => onEdit?.(api)}>
              {t('common.edit')}
            </Button>
          </Space>
        )
      }
    >
      {api ? (
        <div>
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label={t('common.name')}>{api.name}</Descriptions.Item>
            <Descriptions.Item label={t('api.method')}>
              <Tag color={methodColors[api.api.method]}>{api.api.method}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label={t('api.endpoint')}>
              <Text code copyable>
                {api.api.endpoint}
              </Text>
            </Descriptions.Item>
            <Descriptions.Item label={t('api.category')}>
              {api.category ? <Tag>{api.category}</Tag> : '-'}
            </Descriptions.Item>
            <Descriptions.Item label={t('common.description')}>
              <Paragraph style={{ margin: 0 }}>
                {api.description || t('api.noDescription')}
              </Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label={t('api.successCodes')}>
              <Space>
                {api.response.successCodes.map((code) => (
                  <Tag key={code} color="green">
                    {code}
                  </Tag>
                ))}
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label={t('common.createdAt')}>
              {new Date(api.createdAt).toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label={t('common.updatedAt')}>
              {new Date(api.updatedAt).toLocaleString()}
            </Descriptions.Item>
          </Descriptions>

          {api.api.headers && Object.keys(api.api.headers).length > 0 && (
            <div style={{ marginTop: 24 }}>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t('api.headers')}
              </Text>
              <Descriptions column={1} bordered size="small">
                {Object.entries(api.api.headers).map(([key, value]) => (
                  <Descriptions.Item key={key} label={key}>
                    <Text code>{value}</Text>
                  </Descriptions.Item>
                ))}
              </Descriptions>
            </div>
          )}

          <div style={{ marginTop: 24 }}>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>
              {t('api.parameters')} ({api.parameters.length})
            </Text>
            {api.parameters.length > 0 ? (
              <Table
                columns={paramColumns}
                dataSource={api.parameters}
                rowKey="name"
                size="small"
                pagination={false}
              />
            ) : (
              <Text type="secondary">{t('api.noParameters')}</Text>
            )}
          </div>

          {api.response.keyFields.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t('api.keyFields')}
              </Text>
              <Space wrap>
                {api.response.keyFields.map((field) => (
                  <Tag key={field}>{field}</Tag>
                ))}
              </Space>
            </div>
          )}

          {/* Schema Information Section */}
          {(api.schemas?.request || api.schemas?.responses) && (
            <div style={{ marginTop: 24 }}>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t('api.schemas', 'Schemas')}
              </Text>
              <Descriptions column={1} bordered size="small">
                {api.schemas?.request && (
                  <Descriptions.Item label={t('api.requestSchema', 'Request Schema')}>
                    <Space>
                      {api.schemaNames?.request && (
                        <Text code>{api.schemaNames.request}</Text>
                      )}
                      <Button
                        type="link"
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => setSchemaViewerOpen(true)}
                      >
                        {t('common.view', 'View')}
                      </Button>
                    </Space>
                  </Descriptions.Item>
                )}
                {api.schemas?.responses && Object.keys(api.schemas.responses).length > 0 && (
                  <Descriptions.Item label={t('api.responseSchema', 'Response Schema')}>
                    <Space>
                      {api.schemaNames?.responses && Object.values(api.schemaNames.responses)[0] && (
                        <Text code>{Object.values(api.schemaNames.responses)[0]}</Text>
                      )}
                      <Button
                        type="link"
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => setSchemaViewerOpen(true)}
                      >
                        {t('common.view', 'View')}
                      </Button>
                    </Space>
                  </Descriptions.Item>
                )}
              </Descriptions>
            </div>
          )}

          <SchemaViewerModal
            open={schemaViewerOpen}
            title={`${api.name} - ${t('api.schemas', 'Schemas')}`}
            schemas={api.schemas}
            schemaNames={api.schemaNames}
            onClose={() => setSchemaViewerOpen(false)}
          />
        </div>
      ) : (
        <Empty description={t('api.selectApi')} />
      )}
    </Drawer>
  )
}
