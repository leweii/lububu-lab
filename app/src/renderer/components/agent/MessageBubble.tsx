import { Card, Tag, Typography, Collapse, Space } from 'antd'
import {
  UserOutlined,
  RobotOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ApiOutlined,
} from '@ant-design/icons'
import type { AgentMessage, ApiCallResult } from '../../../shared/types/agent'

const { Text, Paragraph } = Typography

interface MessageBubbleProps {
  message: AgentMessage
}

// API调用结果
function ApiCallCard({ apiCall }: { apiCall: ApiCallResult }) {
  const isSuccess = apiCall.success

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{
        padding: '8px 12px',
        background: '#f5f5f5',
        borderRadius: 8,
        border: `1px solid ${isSuccess ? '#d9f7be' : '#ffccc7'}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <ApiOutlined style={{ color: '#666', fontSize: 12 }} />
          <Text style={{ fontSize: 12 }}>{apiCall.apiName}</Text>
          <Tag color={isSuccess ? 'success' : 'error'} style={{ margin: 0, fontSize: 10, lineHeight: '16px', padding: '0 4px' }}>
            {apiCall.response.status}
          </Tag>
          <Text type="secondary" style={{ fontSize: 10 }}>{apiCall.response.duration}ms</Text>
        </div>
        <Collapse
          size="small"
          ghost
          items={[
            {
              key: 'detail',
              label: <Text type="secondary" style={{ fontSize: 11 }}>查看详情</Text>,
              children: (
                <div style={{ fontSize: 11 }}>
                  <div style={{ marginBottom: 8 }}>
                    <Tag color="blue" style={{ fontSize: 10 }}>{apiCall.request.method}</Tag>
                    <Text code style={{ fontSize: 10 }}>{apiCall.request.url}</Text>
                  </div>
                  {apiCall.request.body && (
                    <pre style={{ background: '#fafafa', padding: 6, borderRadius: 4, fontSize: 10, margin: '4px 0', maxHeight: 100, overflow: 'auto' }}>
                      {JSON.stringify(apiCall.request.body, null, 2)}
                    </pre>
                  )}
                  <pre style={{ background: '#fafafa', padding: 6, borderRadius: 4, fontSize: 10, margin: 0, maxHeight: 120, overflow: 'auto' }}>
                    {JSON.stringify(apiCall.response.body, null, 2)}
                  </pre>
                </div>
              ),
            },
          ]}
        />
      </div>
    </div>
  )
}

// 测试执行结果
function TestExecutionCard({ result }: { result: AgentMessage['content']['testExecution'] }) {
  if (!result) return null
  const isSuccess = result.status === 'passed'

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{
        padding: '8px 12px',
        background: '#f5f5f5',
        borderRadius: 8,
        border: `1px solid ${isSuccess ? '#d9f7be' : '#ffccc7'}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          {isSuccess ? (
            <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 12 }} />
          ) : (
            <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: 12 }} />
          )}
          <Text style={{ fontSize: 12 }}>{result.testCaseName}</Text>
          <Tag color={isSuccess ? 'success' : 'error'} style={{ margin: 0, fontSize: 10, lineHeight: '16px', padding: '0 4px' }}>
            {result.status}
          </Tag>
          <Text type="secondary" style={{ fontSize: 10 }}>{result.duration}ms</Text>
        </div>
        {result.steps.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {result.steps.map((step, i) => (
              <div key={i} style={{
                fontSize: 11,
                padding: '4px 8px',
                background: step.status === 'passed' ? '#f6ffed' : step.status === 'failed' ? '#fff2f0' : '#fafafa',
                borderRadius: 4,
              }}>
                <Text type="secondary">#{i + 1}</Text> {step.description}
                {step.error && <Text type="danger" style={{ display: 'block', fontSize: 10 }}>{step.error}</Text>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: isUser ? 'row-reverse' : 'row',
        alignItems: 'flex-start',
        gap: 8,
        marginBottom: 16,
        padding: '0 16px',
      }}
    >
      {/* Avatar */}
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          background: isUser ? '#1677ff' : '#52c41a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontSize: 14,
          flexShrink: 0,
        }}
      >
        {isUser ? <UserOutlined /> : <RobotOutlined />}
      </div>

      {/* Content */}
      <div style={{ maxWidth: isUser ? '60%' : '80%', minWidth: 0 }}>
        {/* Text */}
        {message.content.text && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: isUser ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
              background: isUser ? '#1677ff' : '#fff',
              color: isUser ? '#fff' : '#333',
              border: isUser ? 'none' : '1px solid #e8e8e8',
              fontSize: 14,
              lineHeight: 1.5,
              wordBreak: 'break-word',
            }}
          >
            {message.content.text}
          </div>
        )}

        {/* API Result */}
        {message.content.apiCall && <ApiCallCard apiCall={message.content.apiCall} />}

        {/* Test Result */}
        {message.content.testExecution && <TestExecutionCard result={message.content.testExecution} />}

        {/* Error */}
        {message.content.error && (
          <div style={{
            marginTop: 8,
            padding: '8px 12px',
            background: '#fff2f0',
            border: '1px solid #ffccc7',
            borderRadius: 8,
            fontSize: 12,
            color: '#ff4d4f',
          }}>
            {message.content.error}
          </div>
        )}

        {/* Time */}
        <div style={{
          fontSize: 10,
          color: '#999',
          marginTop: 4,
          textAlign: isUser ? 'right' : 'left',
        }}>
          {new Date(message.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  )
}
