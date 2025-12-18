import { useEffect, useRef, useState } from 'react'
import { Layout, Empty, Spin, Alert, Typography } from 'antd'
import { RobotOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import SessionList from './SessionList'
import MessageBubble from './MessageBubble'
import MentionInput from './MentionInput'
import ResizableSider from '../ResizableSider'
import { useAgentStore } from '../../stores/useAgentStore'

const { Content } = Layout
const { Title, Paragraph } = Typography

export default function AgentChatView() {
  const { t } = useTranslation()
  const {
    sessions,
    currentSession,
    messages,
    loading,
    sending,
    error,
    loadSessions,
    createSession,
    selectSession,
    deleteSession,
    sendMessage,
    clearError,
    consumePendingMessage,
  } = useAgentStore()

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [initialMessage, setInitialMessage] = useState<string>('')

  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  useEffect(() => {
    const pending = consumePendingMessage()
    if (pending) {
      setInitialMessage(pending)
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async (text: string) => {
    if (!currentSession) {
      const session = await createSession()
      if (session) {
        await sendMessage(text)
      }
    } else {
      await sendMessage(text)
    }
  }

  const WelcomeView = () => (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 40,
      }}
    >
      <div
        style={{
          width: 80,
          height: 80,
          borderRadius: 20,
          background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 24,
          boxShadow: '0 8px 24px rgba(17, 153, 142, 0.3)',
        }}
      >
        <RobotOutlined style={{ fontSize: 40, color: '#fff' }} />
      </div>
      <Title level={3} style={{ marginBottom: 8 }}>{t('agent.title')}</Title>
      <Paragraph type="secondary" style={{ textAlign: 'center', maxWidth: 400, marginBottom: 0 }}>
        {t('agent.createOrSelect')}
      </Paragraph>
    </div>
  )

  return (
    <Layout style={{ flex: 1, background: '#fff', overflow: 'hidden' }}>
      {/* Left sidebar - Session list */}
      <ResizableSider storageKey="agent-sessions" defaultWidth={320}>
        <SessionList
          sessions={sessions}
          currentSessionId={currentSession?.id ?? null}
          loading={loading}
          onSelect={selectSession}
          onCreate={createSession}
          onDelete={deleteSession}
        />
      </ResizableSider>

      {/* Right panel - Chat area */}
      <Content style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'linear-gradient(180deg, #f8f9fa 0%, #f0f2f5 100%)' }}>
        {/* Error alert */}
        {error && (
          <Alert
            message={error}
            type="error"
            closable
            onClose={clearError}
            style={{ margin: 16, marginBottom: 0 }}
          />
        )}

        {/* Messages area */}
        <div style={{ flex: 1, overflow: 'auto', overscrollBehavior: 'contain', padding: '16px 0' }}>
          {!currentSession && messages.length === 0 ? (
            <WelcomeView />
          ) : messages.length === 0 ? (
            <Empty description={t('agent.noSession')} style={{ marginTop: 100 }} />
          ) : (
            <>
              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}
              {sending && (
                <div style={{ textAlign: 'center', padding: 16 }}>
                  <Spin tip={t('agent.analyzing')} />
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input area */}
        <MentionInput
          onSend={(text) => {
            handleSend(text)
            setInitialMessage('')
          }}
          loading={sending}
          disabled={loading}
          initialValue={initialMessage}
        />
      </Content>
    </Layout>
  )
}
