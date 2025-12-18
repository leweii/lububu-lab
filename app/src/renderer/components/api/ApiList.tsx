import { Empty, Spin, Input, Typography } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import ApiCard from './ApiCard'
import type { ApiDefinition } from '../../../shared/types/api'

const { Text } = Typography

interface ApiListProps {
  apis: ApiDefinition[]
  loading?: boolean
  selectedApiId?: string | null
  searchValue?: string
  onSearch?: (value: string) => void
  onSelect?: (api: ApiDefinition) => void
  onEdit?: (api: ApiDefinition) => void
  onDelete?: (api: ApiDefinition) => void
  onTest?: (api: ApiDefinition) => void
  onCallInAgent?: (api: ApiDefinition) => void
}

export default function ApiList({
  apis,
  loading,
  selectedApiId,
  searchValue,
  onSearch,
  onSelect,
  onEdit,
  onDelete,
  onTest,
  onCallInAgent,
}: ApiListProps) {
  const { t } = useTranslation()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '0 0 12px 0' }}>
        <Input
          placeholder={t('api.searchApis')}
          prefix={<SearchOutlined />}
          value={searchValue}
          onChange={(e) => onSearch?.(e.target.value)}
          allowClear
        />
      </div>

      <div style={{ flex: 1, overflow: 'auto', background: '#fff', borderRadius: 8, border: '1px solid #f0f0f0' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Spin />
          </div>
        ) : apis.length === 0 ? (
          <Empty
            description={
              searchValue ? (
                <Text type="secondary">{t('api.noMatchingApis')}</Text>
              ) : (
                <Text type="secondary">{t('api.noApis')}</Text>
              )
            }
            style={{ padding: 40 }}
          />
        ) : (
          apis.map((api) => (
            <ApiCard
              key={api.id}
              api={api}
              selected={api.id === selectedApiId}
              onSelect={onSelect}
              onEdit={onEdit}
              onDelete={onDelete}
              onTest={onTest}
              onCallInAgent={onCallInAgent}
            />
          ))
        )}
      </div>

      <div style={{ padding: '12px 0 0 0' }}>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {t('api.totalApis', { count: apis.length })}
        </Text>
      </div>
    </div>
  )
}
