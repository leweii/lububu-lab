/**
 * Test Case Detail Component
 *
 * Displays test case details and execution controls
 */

import React, { useState } from 'react'
import {
  Card,
  Button,
  Space,
  Tag,
  Collapse,
  Typography,
  Descriptions,
  message,
  Result,
  Table,
  Badge,
  Radio,
} from 'antd'
import {
  PlayCircleOutlined,
  EditOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useTestCaseStore } from '../../stores/useTestCaseStore'
import type { TestCaseDefinition, ExecutionResult, StepResult } from '../../../shared/types'

const { Text, Paragraph } = Typography
const { Panel } = Collapse

interface TestCaseDetailProps {
  testCase: TestCaseDefinition
  onEdit?: () => void
}

export const TestCaseDetail: React.FC<TestCaseDetailProps> = ({
  testCase,
  onEdit,
}) => {
  const { t } = useTranslation()
  const { executeTestCase, executing } = useTestCaseStore()
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null)
  const [stopOnFailure, setStopOnFailure] = useState(true)

  const handleExecute = async () => {
    try {
      // Get baseUrl from settings
      const targetConfig = await window.api.settings.get('target_system_config') as { baseUrl?: string } | null
      const baseUrl = targetConfig?.baseUrl || 'http://localhost:3000'

      const result = await executeTestCase(testCase.id, {
        baseUrl,
        stopOnFailure,
      })
      setExecutionResult(result)
      if (result.status === 'passed') {
        message.success('Execution passed')
      } else {
        message.error('Execution failed')
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Execution failed')
    }
  }

  const getStepStatusIcon = (status: StepResult['status']) => {
    switch (status) {
      case 'passed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />
      case 'failed':
        return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
      case 'skipped':
        return <ClockCircleOutlined style={{ color: '#faad14' }} />
    }
  }

  const getStatusBadge = (status: ExecutionResult['status']) => {
    switch (status) {
      case 'passed':
        return <Badge status="success" text={t('testCase.passed')} />
      case 'failed':
        return <Badge status="error" text={t('testCase.failed')} />
      case 'running':
        return <Badge status="processing" text={t('testCase.running')} />
      default:
        return <Badge status="default" text={t('testCase.pending')} />
    }
  }

  return (
    <div style={{ padding: 16 }}>
      {/* Header */}
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Space>
              <Typography.Title level={5} style={{ margin: 0 }}>
                {testCase.name}
              </Typography.Title>
              <Tag>{t('testCase.stepsCount', { count: testCase.steps.length })}</Tag>
            </Space>
            <Space>
              <Button icon={<EditOutlined />} onClick={onEdit}>
                {t('common.edit')}
              </Button>
              <Button
                type="primary"
                icon={<PlayCircleOutlined />}
                onClick={handleExecute}
                loading={executing}
              >
                {t('testCase.execute')}
              </Button>
            </Space>
          </div>
          {testCase.description && (
            <Paragraph type="secondary" style={{ marginBottom: 0 }}>
              {testCase.description}
            </Paragraph>
          )}
          {testCase.tags.length > 0 && (
            <Space size={[4, 4]} wrap>
              {testCase.tags.map((tag) => (
                <Tag key={tag}>{tag}</Tag>
              ))}
            </Space>
          )}
        </Space>
      </Card>

      {/* Execution Config */}
      <Card size="small" title="Execution Config" style={{ marginBottom: 16 }}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <div>
            <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>
              On Failure
            </Text>
            <Radio.Group
              value={stopOnFailure}
              onChange={(e) => setStopOnFailure(e.target.value)}
            >
              <Radio value={true}>Stop on failure</Radio>
              <Radio value={false}>Continue execution</Radio>
            </Radio.Group>
          </div>
        </Space>
      </Card>

      {/* Steps */}
      <Card size="small" title={t('testCase.steps')} style={{ marginBottom: 16 }}>
        <Collapse accordion>
          {testCase.steps.map((step, index) => (
            <Panel
              key={index}
              header={
                <Space>
                  <Tag color="blue">{index + 1}</Tag>
                  <span style={{ flex: 1 }}>{step.description || step.apiName}</span>
                </Space>
              }
            >
              <div style={{ marginBottom: 12 }}>
                <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>{t('api.parameters')}</Text>
                <pre style={{
                  background: '#f5f5f5',
                  padding: 8,
                  borderRadius: 4,
                  margin: 0,
                  fontSize: 12,
                  maxHeight: 150,
                  overflow: 'auto',
                }}>
                  {JSON.stringify(step.parameters, null, 2)}
                </pre>
              </div>
              {step.assertions.length > 0 && (
                <div>
                  <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>{t('testCase.assertions')}</Text>
                  <Table
                    size="small"
                    dataSource={step.assertions.map((a, i) => ({ ...a, key: i }))}
                    columns={[
                      { title: t('testCaseDetail.type'), dataIndex: 'type', width: 100 },
                      { title: t('testCaseDetail.field'), dataIndex: 'field', width: 120, ellipsis: true },
                      {
                        title: t('testCase.expected'),
                        dataIndex: 'expected',
                        ellipsis: true,
                        render: (v) => (
                          <Text code style={{ fontSize: 12 }}>
                            {JSON.stringify(v)}
                          </Text>
                        ),
                      },
                    ]}
                    pagination={false}
                    scroll={{ x: 'max-content' }}
                  />
                </div>
              )}
            </Panel>
          ))}
        </Collapse>
      </Card>

      {/* Execution Result */}
      {executionResult && (
        <Card
          size="small"
          title={
            <Space>
              <span>{t('testCase.executionResult')}</span>
              {getStatusBadge(executionResult.status)}
            </Space>
          }
        >
          <Descriptions size="small" column={2}>
            <Descriptions.Item label={t('testCase.duration')}>
              {executionResult.duration}ms
            </Descriptions.Item>
            <Descriptions.Item label={t('execution.startedAt')}>
              {new Date(executionResult.startedAt).toLocaleString()}
            </Descriptions.Item>
          </Descriptions>

          <Collapse style={{ marginTop: 12 }}>
            {executionResult.steps.map((step, index) => (
              <Panel
                key={index}
                header={
                  <Space>
                    {getStepStatusIcon(step.status)}
                    <span>{t('testCaseDetail.step')} {index + 1}</span>
                    <Text type="secondary">({step.duration}ms)</Text>
                  </Space>
                }
              >
                {step.error && (
                  <Result
                    status="error"
                    title={t('testCaseDetail.executionError')}
                    subTitle={step.error}
                  />
                )}

                {step.apiCall && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ marginBottom: 8 }}>
                      <Text type="secondary">{t('execution.request')}: </Text>
                      <Text code style={{ fontSize: 12 }}>
                        {step.apiCall.request.method} {step.apiCall.request.url}
                      </Text>
                    </div>
                    <div style={{ marginBottom: 8 }}>
                      <Text type="secondary">{t('testCaseDetail.responseStatus')}: </Text>
                      <Tag color={step.apiCall.success ? 'green' : 'red'}>
                        {step.apiCall.response.status} {step.apiCall.response.statusText}
                      </Tag>
                    </div>
                    <div>
                      <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>{t('testPanel.responseBody')}</Text>
                      <pre style={{
                        background: '#f5f5f5',
                        padding: 8,
                        borderRadius: 4,
                        margin: 0,
                        fontSize: 11,
                        maxHeight: 150,
                        overflow: 'auto',
                      }}>
                        {JSON.stringify(step.apiCall.response.body, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}

                {step.assertions.length > 0 && (
                  <div>
                    <Text strong style={{ display: 'block', marginBottom: 8 }}>{t('testCaseDetail.assertionResults')}</Text>
                    <Table
                      size="small"
                      dataSource={step.assertions.map((a, i) => ({ ...a, key: i }))}
                      columns={[
                        {
                          title: t('common.status'),
                          dataIndex: 'passed',
                          width: 50,
                          align: 'center' as const,
                          render: (v) => v
                            ? <CheckCircleOutlined style={{ color: '#52c41a' }} />
                            : <CloseCircleOutlined style={{ color: '#ff4d4f' }} />,
                        },
                        {
                          title: t('testCase.assertions'),
                          dataIndex: 'assertion',
                          width: 140,
                          ellipsis: true,
                          render: (a) => (
                            <Text style={{ fontSize: 12 }}>{a.type}: {a.field}</Text>
                          ),
                        },
                        {
                          title: t('testCase.expected'),
                          dataIndex: ['assertion', 'expected'],
                          width: 100,
                          render: (v) => (
                            <div style={{ maxHeight: 60, overflow: 'auto' }}>
                              <Text code style={{ fontSize: 11, wordBreak: 'break-all' }}>
                                {JSON.stringify(v)}
                              </Text>
                            </div>
                          ),
                        },
                        {
                          title: t('testCase.actual'),
                          dataIndex: 'actual',
                          render: (v) => (
                            <div style={{ maxHeight: 60, overflow: 'auto' }}>
                              <Text code style={{ fontSize: 11, wordBreak: 'break-all' }}>
                                {JSON.stringify(v)}
                              </Text>
                            </div>
                          ),
                        },
                      ]}
                      pagination={false}
                    />
                  </div>
                )}
              </Panel>
            ))}
          </Collapse>
        </Card>
      )}
    </div>
  )
}
