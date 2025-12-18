import { List, Button, Typography, Popconfirm, Empty, Space } from 'antd'
import { PlusOutlined, DeleteOutlined, MessageOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { AgentSession } from '../../../shared/types/agent'

const { Text } = Typography

interface SessionListProps {
  sessions: AgentSession[]
  currentSessionId: string | null
  loading: boolean
  onSelect: (sessionId: string) => void
  onCreate: () => void
  onDelete: (sessionId: string) => void
}

export default function SessionList({
  sessions,
  currentSessionId,
  loading,
  onSelect,
  onCreate,
  onDelete,
}: SessionListProps) {
  const { t } = useTranslation()

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp)
    const now = new Date()
    const isToday = date.toDateString() === now.toDateString()

    if (isToday) {
      return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    }
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '16px', borderBottom: '1px solid #f0f0f0', flexShrink: 0 }}>
        <Space style={{ width: '100%', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 600, fontSize: 15 }}>{t('agent.title')}</span>
          <Button
            type="primary"
            size="small"
            icon={<PlusOutlined />}
            onClick={() => {
              console.log('[SessionList] New session button clicked')
              console.log('[SessionList] onCreate type:', typeof onCreate)
              try {
                const result = onCreate()
                console.log('[SessionList] onCreate returned:', result)
              } catch (err) {
                console.error('[SessionList] onCreate error:', err)
              }
            }}
          >
            {t('agent.newSession')}
          </Button>
        </Space>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflow: 'auto', overscrollBehavior: 'contain' }}>
        {sessions.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={t('agent.noSession')}
            style={{ marginTop: 40 }}
          />
        ) : (
          <List
            loading={loading}
            dataSource={sessions}
            split={false}
            renderItem={(session) => (
              <div
                onClick={() => onSelect(session.id)}
                style={{
                  padding: '8px 12px',
                  cursor: 'pointer',
                  backgroundColor: session.id === currentSessionId ? '#e6f4ff' : undefined,
                  borderBottom: '1px solid #f0f0f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MessageOutlined style={{ fontSize: 14, color: '#1890ff', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text
                        ellipsis
                        style={{
                          fontWeight: 500,
                          fontSize: 13,
                          flex: 1,
                          minWidth: 0,
                        }}
                      >
                        {session.title}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 11, marginLeft: 8, flexShrink: 0 }}>
                        {formatTime(session.updatedAt)}
                      </Text>
                    </div>
                  </div>
                </div>
                <Popconfirm
                  title={t('confirm.deleteTitle')}
                  description={t('confirm.deleteSession')}
                  onConfirm={(e) => {
                    e?.stopPropagation()
                    onDelete(session.id)
                  }}
                  okText={t('common.yes')}
                  cancelText={t('common.no')}
                >
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={(e) => e.stopPropagation()}
                    style={{ marginLeft: 4 }}
                  />
                </Popconfirm>
              </div>
            )}
          />
        )}
      </div>
    </div>
  )
}
