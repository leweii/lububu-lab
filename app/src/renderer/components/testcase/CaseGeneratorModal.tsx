/**
 * Case Generator Modal
 *
 * Modal for generating test cases using LLM (用例裂变)
 */

import React, { useState, useEffect } from 'react'
import {
  Modal,
  Select,
  InputNumber,
  Button,
  Space,
  Typography,
  Card,
  List,
  Tag,
  Collapse,
  message,
  Spin,
  Empty,
  Tooltip,
  Input,
} from 'antd'
import {
  ExperimentOutlined,
  CheckOutlined,
  CloseOutlined,
  CheckCircleOutlined,
  QuestionCircleOutlined,
  EyeOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useTestCaseStore } from '../../stores/useTestCaseStore'
import SchemaViewerModal from '../api/SchemaViewerModal'
import type { ApiDefinition } from '../../../shared/types'

const { Text, Paragraph } = Typography
const { Panel } = Collapse

interface CaseGeneratorModalProps {
  visible: boolean
  onClose: () => void
  apis: ApiDefinition[]
  preSelectedApiId?: string // Pre-select an API when opening from API detail
  onImportSuccess?: (count: number) => void // Callback after successful import
}

export const CaseGeneratorModal: React.FC<CaseGeneratorModalProps> = ({
  visible,
  onClose,
  apis,
  preSelectedApiId,
  onImportSuccess,
}) => {
  const { t } = useTranslation()
  const {
    generatedCases,
    generating,
    generateTestCases,
    acceptGeneratedCase,
    rejectGeneratedCase,
    acceptAllGenerated,
    importAcceptedCases,
    clearGeneratedCases,
  } = useTestCaseStore()

  const [selectedApiId, setSelectedApiId] = useState<string>('')
  const [count, setCount] = useState(8)
  const [userPrompt, setUserPrompt] = useState<string>('')
  const [step, setStep] = useState<'config' | 'review'>('config')
  const [schemaViewerOpen, setSchemaViewerOpen] = useState(false)
  const [schemaViewType, setSchemaViewType] = useState<'request' | 'response'>('request')

  // Reset state when modal closes
  useEffect(() => {
    if (!visible) {
      setStep('config')
      clearGeneratedCases()
      setSelectedApiId('')
      setUserPrompt('')
    }
  }, [visible])

  // Pre-select API when provided
  useEffect(() => {
    if (visible && preSelectedApiId) {
      setSelectedApiId(preSelectedApiId)
    }
  }, [visible, preSelectedApiId])

  const handleGenerate = async () => {
    if (!selectedApiId) {
      message.warning(t('caseGenerator.selectApiFirst'))
      return
    }

    await generateTestCases(selectedApiId, {
      count,
      context: userPrompt || undefined,
    })

    setStep('review')
  }

  const handleImport = async () => {
    const acceptedCount = generatedCases.filter((c) => c.accepted === true).length
    if (acceptedCount === 0) {
      message.warning(t('caseGenerator.selectCasesToImport'))
      return
    }

    const imported = await importAcceptedCases()
    if (imported > 0) {
      message.success(t('testCase.importSuccess', { count: imported }))
      onImportSuccess?.(imported)
      onClose()
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'positive': return 'green'
      case 'negative': return 'red'
      case 'boundary': return 'orange'
      case 'exception': return 'purple'
      default: return 'default'
    }
  }

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'positive': return t('caseGenerator.categoryPositive')
      case 'negative': return t('caseGenerator.categoryNegative')
      case 'boundary': return t('caseGenerator.categoryBoundary')
      case 'exception': return t('caseGenerator.categoryException')
      default: return category
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'P0': return 'red'
      case 'P1': return 'orange'
      case 'P2': return 'blue'
      default: return 'default'
    }
  }

  const acceptedCount = generatedCases.filter((c) => c.accepted === true).length
  const rejectedCount = generatedCases.filter((c) => c.accepted === false).length
  const pendingCount = generatedCases.filter((c) => c.accepted === undefined).length

  return (
    <Modal
      title={
        <Space>
          <ExperimentOutlined style={{ fontSize: 18, color: '#722ed1' }} />
          <span>{t('caseGenerator.title')}</span>
          <Tooltip title={t('caseGenerator.tooltip')}>
            <QuestionCircleOutlined style={{ color: '#999' }} />
          </Tooltip>
        </Space>
      }
      open={visible}
      onCancel={onClose}
      width={900}
      footer={
        step === 'config' ? (
          <Space>
            <Button onClick={onClose}>{t('common.cancel')}</Button>
            <Button
              type="primary"
              icon={<ExperimentOutlined />}
              onClick={handleGenerate}
              loading={generating}
            >
              {t('caseGenerator.startGenerate')}
            </Button>
          </Space>
        ) : (
          <Space>
            <Button onClick={() => setStep('config')}>{t('caseGenerator.backToConfig')}</Button>
            <Button onClick={acceptAllGenerated} disabled={pendingCount === 0}>
              {t('caseGenerator.acceptAll')}
            </Button>
            <Button
              type="primary"
              icon={<CheckCircleOutlined />}
              onClick={handleImport}
              disabled={acceptedCount === 0}
            >
              {t('caseGenerator.importSelected', { count: acceptedCount })}
            </Button>
          </Space>
        )
      }
    >
      {step === 'config' ? (
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          {/* API Selection */}
          <div>
            <Text strong>{t('caseGenerator.selectApi')}</Text>
            <Select
              style={{ width: '100%', marginTop: 8 }}
              placeholder={t('caseGenerator.selectApiPlaceholder')}
              value={selectedApiId || undefined}
              onChange={setSelectedApiId}
              showSearch
              optionFilterProp="children"
            >
              {(apis || []).map((api) => (
                <Select.Option key={api.id} value={api.id}>
                  <Space>
                    <Tag>{api.api.method}</Tag>
                    <span>{api.name}</span>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {api.api.endpoint}
                    </Text>
                  </Space>
                </Select.Option>
              ))}
            </Select>
          </div>

          {/* Generation Config */}
          <div>
            <Text strong>{t('caseGenerator.generateCount')}</Text>
            <div style={{ marginTop: 8 }}>
              <InputNumber
                min={1}
                max={12}
                value={count}
                onChange={(v) => setCount(v || 8)}
                style={{ width: 120 }}
              />
              <Text type="secondary" style={{ marginLeft: 8 }}>
                {t('caseGenerator.countHint')}
              </Text>
            </div>
          </div>

          {/* User Prompt */}
          <div>
            <Text strong>{t('caseGenerator.userPrompt')}</Text>
            <Text type="secondary" style={{ marginLeft: 8 }}>
              ({t('common.optional')})
            </Text>
            <Input.TextArea
              style={{ marginTop: 8 }}
              placeholder={t('caseGenerator.userPromptPlaceholder')}
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              rows={3}
              maxLength={500}
              showCount
            />
          </div>

          {/* Selected API Info */}
          {selectedApiId && (
            <Card size="small" title={t('caseGenerator.apiDetails')}>
              {(() => {
                const selectedApi = (apis || []).find((a) => a.id === selectedApiId)
                if (!selectedApi) return null
                const hasSchemas = selectedApi.schemas?.request || selectedApi.schemas?.responses
                return (
                  <>
                    <Space direction="vertical" style={{ width: '100%' }}>
                      <div>
                        <Tag color="blue">{selectedApi.api.method}</Tag>
                        <Text code>{selectedApi.api.endpoint}</Text>
                      </div>
                      <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                        {selectedApi.description || t('caseGenerator.noDescription')}
                      </Paragraph>
                      <Text type="secondary">
                        {t('caseGenerator.paramCount', {
                          total: selectedApi.parameters.length,
                          required: selectedApi.parameters.filter((p) => p.required).length,
                        })}
                      </Text>
                      {hasSchemas && (
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                          {selectedApi.schemas?.request && (
                            <Tag
                              color="blue"
                              style={{ cursor: 'pointer' }}
                              onClick={() => {
                                setSchemaViewType('request')
                                setSchemaViewerOpen(true)
                              }}
                            >
                              <EyeOutlined style={{ marginRight: 4 }} />
                              {t('api.requestSchema')}: {selectedApi.schemaNames?.request || 'Request'}
                            </Tag>
                          )}
                          {selectedApi.schemas?.responses && Object.keys(selectedApi.schemas.responses).length > 0 && (
                            <Tag
                              color="green"
                              style={{ cursor: 'pointer' }}
                              onClick={() => {
                                setSchemaViewType('response')
                                setSchemaViewerOpen(true)
                              }}
                            >
                              <EyeOutlined style={{ marginRight: 4 }} />
                              {t('api.responseSchema')}: {selectedApi.schemaNames?.responses ? Object.values(selectedApi.schemaNames.responses)[0] : 'Response'}
                            </Tag>
                          )}
                        </div>
                      )}
                    </Space>
                    <SchemaViewerModal
                      open={schemaViewerOpen}
                      title={`${selectedApi.name} - ${schemaViewType === 'request' ? t('api.requestSchema') : t('api.responseSchema')}`}
                      schemas={schemaViewType === 'request'
                        ? { request: selectedApi.schemas?.request }
                        : { responses: selectedApi.schemas?.responses }
                      }
                      schemaNames={schemaViewType === 'request'
                        ? { request: selectedApi.schemaNames?.request }
                        : { responses: selectedApi.schemaNames?.responses }
                      }
                      onClose={() => setSchemaViewerOpen(false)}
                    />
                  </>
                )
              })()}
            </Card>
          )}
        </Space>
      ) : (
        <div>
          {generating ? (
            <div style={{ textAlign: 'center', padding: 60 }}>
              <Spin size="large" />
              <div style={{ marginTop: 16 }}>
                <Text type="secondary">{t('caseGenerator.generating')}</Text>
              </div>
            </div>
          ) : generatedCases.length === 0 ? (
            <Empty description={t('caseGenerator.noGenerated')} />
          ) : (
            <>
              {/* Stats */}
              <div style={{ marginBottom: 16 }}>
                <Space>
                  <Tag color="green">{t('caseGenerator.accepted')}: {acceptedCount}</Tag>
                  <Tag color="red">{t('caseGenerator.rejected')}: {rejectedCount}</Tag>
                  <Tag>{t('caseGenerator.pendingReview')}: {pendingCount}</Tag>
                </Space>
              </div>

              {/* Generated Cases List */}
              <div style={{ maxHeight: 500, overflow: 'auto' }}>
                <List
                  dataSource={generatedCases}
                  renderItem={(tc, index) => (
                    <Card
                      size="small"
                      style={{
                        marginBottom: 12,
                        borderColor: tc.accepted === true
                          ? '#52c41a'
                          : tc.accepted === false
                            ? '#ff4d4f'
                            : undefined,
                        opacity: tc.accepted === false ? 0.6 : 1,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Space direction="vertical" size="small" style={{ flex: 1 }}>
                          <Space>
                            <Text strong>{tc.name}</Text>
                            <Tag color={getCategoryColor(tc.category)}>
                              {getCategoryLabel(tc.category)}
                            </Tag>
                            <Tag color={getPriorityColor(tc.priority)}>
                              {tc.priority}
                            </Tag>
                          </Space>
                          <Text type="secondary">{tc.description}</Text>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            <em>{t('caseGenerator.rationale')}: {tc.rationale}</em>
                          </Text>
                          <Collapse ghost size="small">
                            <Panel header={t('caseGenerator.stepsCount', { count: tc.steps.length })} key="steps">
                              {tc.steps.map((step, i) => {
                                const stepApi = (apis || []).find((a) => a.id === step.apiId)
                                return (
                                  <div key={i} style={{ marginBottom: 12, padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                                    <div style={{ marginBottom: 8 }}>
                                      <Tag>{i + 1}</Tag>
                                      <Text strong>{step.description || step.apiName}</Text>
                                    </div>
                                    {/* Request */}
                                    <div style={{ marginLeft: 24, marginBottom: 8 }}>
                                      <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
                                        {t('caseGenerator.request')}:
                                      </Text>
                                      {stepApi && (
                                        <div style={{ marginBottom: 4 }}>
                                          <Tag color="blue" style={{ fontSize: 11 }}>{stepApi.api.method}</Tag>
                                          <Text code style={{ fontSize: 11 }}>{stepApi.api.endpoint}</Text>
                                        </div>
                                      )}
                                      <pre style={{
                                        background: '#f5f5f5',
                                        padding: 8,
                                        borderRadius: 4,
                                        margin: 0,
                                        fontSize: 11,
                                        maxHeight: 100,
                                        overflow: 'auto',
                                      }}>
                                        {JSON.stringify(step.parameters, null, 2)}
                                      </pre>
                                    </div>
                                    {/* Expected Response */}
                                    {step.assertions.length > 0 && (
                                      <div style={{ marginLeft: 24 }}>
                                        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
                                          {t('caseGenerator.expectedResponse')}:
                                        </Text>
                                        {step.assertions.map((assertion, j) => (
                                          <div key={j} style={{ fontSize: 11, marginBottom: 2 }}>
                                            <Tag style={{ fontSize: 10 }}>{assertion.type}</Tag>
                                            <Text code style={{ fontSize: 11 }}>
                                              {assertion.field} = {JSON.stringify(assertion.expected)}
                                            </Text>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </Panel>
                          </Collapse>
                        </Space>
                        <Space direction="vertical">
                          <Button
                            type={tc.accepted === true ? 'primary' : 'default'}
                            icon={<CheckOutlined />}
                            onClick={() => acceptGeneratedCase(index)}
                            size="small"
                          >
                            {t('caseGenerator.accept')}
                          </Button>
                          <Button
                            danger={tc.accepted === false}
                            icon={<CloseOutlined />}
                            onClick={() => rejectGeneratedCase(index)}
                            size="small"
                          >
                            {t('caseGenerator.reject')}
                          </Button>
                        </Space>
                      </div>
                    </Card>
                  )}
                />
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  )
}
