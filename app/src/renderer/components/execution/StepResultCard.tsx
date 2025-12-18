/**
 * Step Result Card Component
 *
 * Displays single step result with request/response
 */

import React, { useState } from 'react'
import { Card, Tag, Typography, Space, Collapse, Descriptions } from 'antd'
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  RightOutlined,
  DownOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { AssertionResult } from './AssertionResult'
import type { StepResult } from '../../../shared/types'

const { Text } = Typography
const { Panel } = Collapse

interface StepResultCardProps {
  step: StepResult
  stepNumber: number
  apiName?: string
}

export const StepResultCard: React.FC<StepResultCardProps> = ({
  step,
  stepNumber,
  apiName,
}) => {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)

  const getStatusIcon = () => {
    switch (step.status) {
      case 'passed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />
      case 'failed':
        return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
      case 'skipped':
        return <ClockCircleOutlined style={{ color: '#faad14' }} />
    }
  }

  const getStatusColor = () => {
    switch (step.status) {
      case 'passed':
        return 'success'
      case 'failed':
        return 'error'
      case 'skipped':
        return 'warning'
    }
  }

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`
    return `${(ms / 1000).toFixed(2)}s`
  }

  const passedCount = step.assertions.filter((a) => a.passed).length
  const totalCount = step.assertions.length

  return (
    <Card
      size="small"
      style={{
        marginBottom: 8,
        borderLeft: `3px solid ${step.status === 'passed' ? '#52c41a' : step.status === 'failed' ? '#ff4d4f' : '#faad14'}`,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer',
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <Space>
          {expanded ? <DownOutlined /> : <RightOutlined />}
          <Tag color="blue">{stepNumber}</Tag>
          {getStatusIcon()}
          <Text strong>{apiName || `Step ${stepNumber}`}</Text>
        </Space>
        <Space>
          {totalCount > 0 && (
            <Text type={passedCount === totalCount ? 'success' : 'danger'}>
              {passedCount}/{totalCount} {t('testCase.assertions').toLowerCase()}
            </Text>
          )}
          <Tag color={getStatusColor()}>{step.status}</Tag>
          <Text type="secondary">{formatDuration(step.duration)}</Text>
        </Space>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div style={{ marginTop: 16 }}>
          {/* Error */}
          {step.error && (
            <div
              style={{
                padding: 12,
                backgroundColor: '#fff2f0',
                borderRadius: 4,
                marginBottom: 12,
              }}
            >
              <Text type="danger">{step.error}</Text>
            </div>
          )}

          {/* Request/Response */}
          {step.apiCall && (
            <Collapse defaultActiveKey={['request']} style={{ marginBottom: 12 }}>
              <Panel
                header={
                  <Space>
                    <Text strong>{t('execution.request')}</Text>
                    <Text code style={{ fontSize: 12 }}>
                      {step.apiCall.request.method} {step.apiCall.request.url}
                    </Text>
                  </Space>
                }
                key="request"
              >
                {step.apiCall.request.headers &&
                  Object.keys(step.apiCall.request.headers).length > 0 && (
                    <div style={{ marginBottom: 12 }}>
                      <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>
                        Headers
                      </Text>
                      <pre
                        style={{
                          background: '#f5f5f5',
                          padding: 8,
                          borderRadius: 4,
                          margin: 0,
                          fontSize: 11,
                          maxHeight: 100,
                          overflow: 'auto',
                        }}
                      >
                        {JSON.stringify(step.apiCall.request.headers, null, 2)}
                      </pre>
                    </div>
                  )}
                {step.apiCall.request.body !== undefined && step.apiCall.request.body !== null && (
                  <div>
                    <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>
                      Body
                    </Text>
                    <pre
                      style={{
                        background: '#f5f5f5',
                        padding: 8,
                        borderRadius: 4,
                        margin: 0,
                        fontSize: 11,
                        maxHeight: 150,
                        overflow: 'auto',
                      }}
                    >
                      {typeof step.apiCall.request.body === 'string'
                        ? step.apiCall.request.body
                        : JSON.stringify(step.apiCall.request.body as object, null, 2)}
                    </pre>
                  </div>
                )}
              </Panel>

              <Panel
                header={
                  <Space>
                    <Text strong>{t('execution.response')}</Text>
                    <Tag color={step.apiCall.success ? 'green' : 'red'}>
                      {step.apiCall.response.status} {step.apiCall.response.statusText}
                    </Tag>
                    <Text type="secondary">{step.apiCall.response.duration}ms</Text>
                  </Space>
                }
                key="response"
              >
                <pre
                  style={{
                    background: '#f5f5f5',
                    padding: 8,
                    borderRadius: 4,
                    margin: 0,
                    fontSize: 11,
                    maxHeight: 200,
                    overflow: 'auto',
                  }}
                >
                  {typeof step.apiCall.response.body === 'string'
                    ? step.apiCall.response.body
                    : JSON.stringify(step.apiCall.response.body, null, 2)}
                </pre>
              </Panel>
            </Collapse>
          )}

          {/* Assertions */}
          {step.assertions.length > 0 && (
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t('testCase.assertions')} ({passedCount}/{totalCount})
              </Text>
              {step.assertions.map((assertion, index) => (
                <AssertionResult key={index} result={assertion} />
              ))}
            </div>
          )}

          {/* Extracted Variables */}
          {step.extractedVariables && Object.keys(step.extractedVariables).length > 0 && (
            <div style={{ marginTop: 12 }}>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t('execution.extractedVariables')}
              </Text>
              <Descriptions size="small" bordered column={1}>
                {Object.entries(step.extractedVariables).map(([key, value]) => (
                  <Descriptions.Item key={key} label={key}>
                    <Text code style={{ fontSize: 11 }}>
                      {JSON.stringify(value as unknown)}
                    </Text>
                  </Descriptions.Item>
                ))}
              </Descriptions>
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

export default StepResultCard
