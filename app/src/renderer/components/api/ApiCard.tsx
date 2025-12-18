import { Tag, Typography, Dropdown, Button } from 'antd'
import { MoreOutlined, EditOutlined, DeleteOutlined, PlayCircleOutlined, RobotOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { MenuProps } from 'antd'
import type { ApiDefinition } from '../../../shared/types/api'

const { Text } = Typography

interface ApiCardProps {
  api: ApiDefinition
  selected?: boolean
  onSelect?: (api: ApiDefinition) => void
  onEdit?: (api: ApiDefinition) => void
  onDelete?: (api: ApiDefinition) => void
  onTest?: (api: ApiDefinition) => void
  onCallInAgent?: (api: ApiDefinition) => void
}

const methodColors: Record<string, string> = {
  GET: '#52c41a',
  POST: '#1677ff',
  PUT: '#fa8c16',
  DELETE: '#ff4d4f',
  PATCH: '#722ed1',
  HEAD: '#8c8c8c',
  OPTIONS: '#8c8c8c',
}

const methodBgColors: Record<string, string> = {
  GET: '#f6ffed',
  POST: '#e6f4ff',
  PUT: '#fff7e6',
  DELETE: '#fff2f0',
  PATCH: '#f9f0ff',
  HEAD: '#fafafa',
  OPTIONS: '#fafafa',
}

export default function ApiCard({
  api,
  selected,
  onSelect,
  onEdit,
  onDelete,
  onTest,
  onCallInAgent,
}: ApiCardProps) {
  const { t } = useTranslation()

  const menuItems: MenuProps['items'] = [
    {
      key: 'edit',
      icon: <EditOutlined />,
      label: t('common.edit'),
      onClick: () => onEdit?.(api),
    },
    {
      key: 'test',
      icon: <PlayCircleOutlined />,
      label: t('common.test'),
      onClick: () => onTest?.(api),
    },
    {
      key: 'agent',
      icon: <RobotOutlined />,
      label: t('api.callInAgent'),
      onClick: () => onCallInAgent?.(api),
    },
    {
      type: 'divider',
    },
    {
      key: 'delete',
      icon: <DeleteOutlined />,
      label: t('common.delete'),
      danger: true,
      onClick: () => onDelete?.(api),
    },
  ]

  const method = api.api.method
  const hasSchemas = api.schemaNames?.request || api.schemaNames?.responses

  return (
    <div
      onClick={() => onSelect?.(api)}
      style={{
        padding: '10px 12px',
        marginBottom: 1,
        background: selected ? '#e6f4ff' : '#fff',
        borderLeft: selected ? '3px solid #1677ff' : '3px solid transparent',
        cursor: 'pointer',
        transition: 'all 0.2s',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
      onMouseEnter={(e) => {
        if (!selected) e.currentTarget.style.background = '#fafafa'
      }}
      onMouseLeave={(e) => {
        if (!selected) e.currentTarget.style.background = '#fff'
      }}
    >
      {/* Method Tag */}
      <Tag
        style={{
          margin: 0,
          minWidth: 60,
          textAlign: 'center',
          fontWeight: 600,
          fontSize: 11,
          border: 'none',
          background: methodBgColors[method] || '#fafafa',
          color: methodColors[method] || '#8c8c8c',
        }}
      >
        {method}
      </Tag>

      {/* Endpoint */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <Text
          style={{
            fontSize: 13,
            fontFamily: 'Monaco, Menlo, Consolas, monospace',
            color: '#333',
            display: 'block',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {api.api.endpoint}
        </Text>
        {hasSchemas && (
          <div style={{ marginTop: 2 }}>
            {api.schemaNames?.request && (
              <Text type="secondary" style={{ fontSize: 10, marginRight: 8 }}>
                Req: <Text code style={{ fontSize: 10 }}>{api.schemaNames.request}</Text>
              </Text>
            )}
            {api.schemaNames?.responses && (
              <Text type="secondary" style={{ fontSize: 10 }}>
                Res: <Text code style={{ fontSize: 10 }}>{Object.values(api.schemaNames.responses)[0]}</Text>
              </Text>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <Dropdown menu={{ items: menuItems }} trigger={['click']}>
        <Button
          type="text"
          size="small"
          icon={<MoreOutlined />}
          onClick={(e) => e.stopPropagation()}
          style={{ opacity: 0.6 }}
        />
      </Dropdown>
    </div>
  )
}
