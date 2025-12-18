import { Modal, Typography, Tabs, Empty } from 'antd'
import { useTranslation } from 'react-i18next'
import type { JsonSchema, ApiSchemas, ApiSchemaNames } from '../../../shared/types/api'

const { Text } = Typography

interface SchemaViewerModalProps {
  open: boolean
  title?: string
  schemas?: ApiSchemas
  schemaNames?: ApiSchemaNames
  onClose: () => void
}

function formatSchema(schema: JsonSchema | undefined): string {
  if (!schema) return ''
  return JSON.stringify(schema, null, 2)
}

function SchemaDisplay({ schema, name }: { schema?: JsonSchema; name?: string }) {
  const { t } = useTranslation()

  if (!schema) {
    return <Empty description={t('api.noSchema', 'No schema available')} />
  }

  return (
    <div>
      {name && (
        <div style={{ marginBottom: 12 }}>
          <Text strong>{t('api.schemaName', 'Schema Name')}: </Text>
          <Text code>{name}</Text>
        </div>
      )}
      <pre
        style={{
          backgroundColor: '#f5f5f5',
          padding: 16,
          borderRadius: 6,
          overflow: 'auto',
          maxHeight: 400,
          fontSize: 12,
          fontFamily: 'Monaco, Menlo, Consolas, monospace',
          margin: 0,
        }}
      >
        {formatSchema(schema)}
      </pre>
    </div>
  )
}

export default function SchemaViewerModal({
  open,
  title,
  schemas,
  schemaNames,
  onClose,
}: SchemaViewerModalProps) {
  const { t } = useTranslation()

  const hasRequest = !!schemas?.request
  const hasResponses = schemas?.responses && Object.keys(schemas.responses).length > 0

  if (!hasRequest && !hasResponses) {
    return (
      <Modal
        title={title || t('api.schemaViewer', 'Schema Viewer')}
        open={open}
        onCancel={onClose}
        footer={null}
        width={600}
      >
        <Empty description={t('api.noSchemas', 'No schemas available')} />
      </Modal>
    )
  }

  const tabItems = []

  if (hasRequest) {
    tabItems.push({
      key: 'request',
      label: t('api.requestSchema', 'Request Schema'),
      children: <SchemaDisplay schema={schemas?.request} name={schemaNames?.request} />,
    })
  }

  if (hasResponses) {
    // Add each response as a separate tab
    for (const [code, schema] of Object.entries(schemas!.responses!)) {
      tabItems.push({
        key: `response-${code}`,
        label: `${t('api.response', 'Response')} ${code}`,
        children: <SchemaDisplay schema={schema} name={schemaNames?.responses?.[code]} />,
      })
    }
  }

  return (
    <Modal
      title={title || t('api.schemaViewer', 'Schema Viewer')}
      open={open}
      onCancel={onClose}
      footer={null}
      width={700}
    >
      {tabItems.length === 1 ? (
        tabItems[0].children
      ) : (
        <Tabs items={tabItems} />
      )}
    </Modal>
  )
}
