/**
 * Test Case Editor Modal
 *
 * Modal for creating and editing test cases
 */

import React, { useState, useEffect } from 'react'
import {
  Modal,
  Form,
  Input,
  Button,
  Space,
  Select,
  Card,
  Typography,
  Tag,
  Collapse,
  InputNumber,
  message,
  Divider,
  Tooltip,
  Empty,
} from 'antd'
import {
  PlusOutlined,
  DeleteOutlined,
  DragOutlined,
  ApiOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons'
import type { TestCaseDefinition, TestStep, Assertion, ApiDefinition } from '../../../shared/types'

const { Text, Paragraph } = Typography
const { TextArea } = Input
const { Panel } = Collapse

interface TestCaseEditorModalProps {
  visible: boolean
  testCase?: TestCaseDefinition | null
  apis: ApiDefinition[]
  onSave: (testCase: Partial<TestCaseDefinition>) => Promise<boolean>
  onClose: () => void
}

const ASSERTION_TYPES = [
  { value: 'status_code', label: '状态码' },
  { value: 'equals', label: '等于' },
  { value: 'contains', label: '包含' },
  { value: 'exists', label: '存在' },
  { value: 'matches', label: '正则匹配' },
]

export const TestCaseEditorModal: React.FC<TestCaseEditorModalProps> = ({
  visible,
  testCase,
  apis,
  onSave,
  onClose,
}) => {
  const [form] = Form.useForm()
  const [steps, setSteps] = useState<Partial<TestStep>[]>([])
  const [saving, setSaving] = useState(false)
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>([])

  const isEditMode = !!testCase

  useEffect(() => {
    if (visible) {
      if (testCase) {
        form.setFieldsValue({
          name: testCase.name,
          description: testCase.description,
        })
        setSteps(testCase.steps || [])
        setTags(testCase.tags || [])
      } else {
        form.resetFields()
        setSteps([])
        setTags([])
      }
    }
  }, [visible, testCase, form])

  const handleAddStep = () => {
    setSteps([
      ...steps,
      {
        order: steps.length,
        apiId: '',
        apiName: '',
        description: '',
        parameters: {},
        assertions: [],
      },
    ])
  }

  const handleRemoveStep = (index: number) => {
    const newSteps = steps.filter((_, i) => i !== index)
    setSteps(newSteps.map((s, i) => ({ ...s, order: i })))
  }

  const handleStepChange = (index: number, field: string, value: unknown) => {
    const newSteps = [...steps]

    if (field === 'apiId') {
      const api = (apis || []).find((a) => a.id === value)
      newSteps[index] = {
        ...newSteps[index],
        apiId: value as string,
        apiName: api?.name || '',
        description: api?.description || '',
      }
    } else {
      (newSteps[index] as Record<string, unknown>)[field] = value
    }

    setSteps(newSteps)
  }

  const handleParametersChange = (index: number, value: string) => {
    try {
      const params = JSON.parse(value)
      handleStepChange(index, 'parameters', params)
    } catch {
      // Invalid JSON, keep as string for now
    }
  }

  const handleAddAssertion = (stepIndex: number) => {
    const newSteps = [...steps]
    const assertions = newSteps[stepIndex].assertions || []
    newSteps[stepIndex].assertions = [
      ...assertions,
      { type: 'status_code' as const, field: 'status', expected: 200 },
    ]
    setSteps(newSteps)
  }

  const handleRemoveAssertion = (stepIndex: number, assertionIndex: number) => {
    const newSteps = [...steps]
    newSteps[stepIndex].assertions = (newSteps[stepIndex].assertions || []).filter(
      (_, i) => i !== assertionIndex
    )
    setSteps(newSteps)
  }

  const handleAssertionChange = (
    stepIndex: number,
    assertionIndex: number,
    field: string,
    value: unknown
  ) => {
    const newSteps = [...steps]
    const assertions = [...(newSteps[stepIndex].assertions || [])]
    assertions[assertionIndex] = { ...assertions[assertionIndex], [field]: value } as Assertion
    newSteps[stepIndex].assertions = assertions
    setSteps(newSteps)
  }

  const handleAddTag = () => {
    if (tagInput && !tags.includes(tagInput)) {
      setTags([...tags, tagInput])
      setTagInput('')
    }
  }

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag))
  }

  const handleSave = async () => {
    try {
      await form.validateFields()

      if (steps.length === 0) {
        message.warning('请至少添加一个测试步骤')
        return
      }

      // Validate steps
      for (let i = 0; i < steps.length; i++) {
        if (!steps[i].apiId) {
          message.warning(`步骤 ${i + 1} 请选择 API`)
          return
        }
      }

      setSaving(true)
      const values = form.getFieldsValue()

      const testCaseData: Partial<TestCaseDefinition> = {
        ...(testCase?.id && { id: testCase.id }),
        name: values.name,
        description: values.description || null,
        steps: steps.map((s, i) => ({
          order: i,
          apiId: s.apiId!,
          apiName: s.apiName!,
          description: s.description || '',
          parameters: s.parameters || {},
          assertions: s.assertions || [],
          extractVariables: s.extractVariables,
        })),
        tags,
      }

      const success = await onSave(testCaseData)
      if (success) {
        message.success(isEditMode ? '保存成功' : '创建成功')
        onClose()
      }
    } catch (error) {
      console.error('Save failed:', error)
    } finally {
      setSaving(false)
    }
  }

  const getApiOptions = () => {
    return (apis || []).map((api) => ({
      value: api.id,
      label: (
        <Space>
          <Tag color="blue">{api.api.method}</Tag>
          <span>{api.name}</span>
        </Space>
      ),
    }))
  }

  return (
    <Modal
      title={isEditMode ? '编辑测试用例' : '创建测试用例'}
      open={visible}
      onCancel={onClose}
      width={900}
      footer={
        <Space>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" onClick={handleSave} loading={saving}>
            {isEditMode ? '保存' : '创建'}
          </Button>
        </Space>
      }
      styles={{ body: { maxHeight: '70vh', overflow: 'auto' } }}
    >
      <Form form={form} layout="vertical">
        {/* Basic Info */}
        <Card size="small" title="基本信息" style={{ marginBottom: 16 }}>
          <Form.Item
            name="name"
            label="用例名称"
            rules={[{ required: true, message: '请输入用例名称' }]}
          >
            <Input placeholder="请输入测试用例名称" />
          </Form.Item>

          <Form.Item name="description" label="描述">
            <TextArea rows={2} placeholder="请输入用例描述（可选）" />
          </Form.Item>

          <Form.Item label="标签">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Space>
                <Input
                  placeholder="添加标签"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onPressEnter={handleAddTag}
                  style={{ width: 200 }}
                />
                <Button onClick={handleAddTag}>添加</Button>
              </Space>
              {tags.length > 0 && (
                <Space size={[4, 4]} wrap>
                  {tags.map((tag) => (
                    <Tag
                      key={tag}
                      closable
                      onClose={() => handleRemoveTag(tag)}
                    >
                      {tag}
                    </Tag>
                  ))}
                </Space>
              )}
            </Space>
          </Form.Item>
        </Card>

        {/* Steps */}
        <Card
          size="small"
          title={
            <Space>
              <span>测试步骤</span>
              <Tooltip title="按顺序执行的 API 调用步骤">
                <QuestionCircleOutlined style={{ color: '#999' }} />
              </Tooltip>
            </Space>
          }
          extra={
            <Button
              type="primary"
              size="small"
              icon={<PlusOutlined />}
              onClick={handleAddStep}
            >
              添加步骤
            </Button>
          }
        >
          {steps.length === 0 ? (
            <Empty description="暂无步骤，请添加测试步骤">
              <Button type="primary" icon={<PlusOutlined />} onClick={handleAddStep}>
                添加第一个步骤
              </Button>
            </Empty>
          ) : (
            <Collapse accordion>
              {steps.map((step, index) => (
                <Panel
                  key={index}
                  header={
                    <Space>
                      <DragOutlined style={{ color: '#999', cursor: 'move' }} />
                      <Tag color="blue">{index + 1}</Tag>
                      <span>{step.apiName || '选择 API'}</span>
                      {step.assertions && step.assertions.length > 0 && (
                        <Tag color="green">{step.assertions.length} 断言</Tag>
                      )}
                    </Space>
                  }
                  extra={
                    <Button
                      type="text"
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRemoveStep(index)
                      }}
                    />
                  }
                >
                  <Space direction="vertical" style={{ width: '100%' }} size="middle">
                    {/* API Selection */}
                    <div>
                      <Text strong>选择 API</Text>
                      <Select
                        style={{ width: '100%', marginTop: 8 }}
                        placeholder="选择要调用的 API"
                        value={step.apiId || undefined}
                        onChange={(v) => handleStepChange(index, 'apiId', v)}
                        options={getApiOptions()}
                        showSearch
                        optionFilterProp="label"
                      />
                    </div>

                    {/* Step Description */}
                    <div>
                      <Text strong>步骤描述</Text>
                      <Input
                        style={{ marginTop: 8 }}
                        placeholder="描述这一步骤的目的"
                        value={step.description || ''}
                        onChange={(e) => handleStepChange(index, 'description', e.target.value)}
                      />
                    </div>

                    {/* Parameters */}
                    <div>
                      <Text strong>请求参数 (JSON)</Text>
                      <TextArea
                        style={{ marginTop: 8, fontFamily: 'monospace' }}
                        rows={4}
                        placeholder='{"param1": "value1", "param2": "value2"}'
                        defaultValue={JSON.stringify(step.parameters || {}, null, 2)}
                        onChange={(e) => handleParametersChange(index, e.target.value)}
                      />
                    </div>

                    {/* Assertions */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text strong>断言</Text>
                        <Button
                          size="small"
                          icon={<PlusOutlined />}
                          onClick={() => handleAddAssertion(index)}
                        >
                          添加断言
                        </Button>
                      </div>

                      {(step.assertions || []).length > 0 ? (
                        <div style={{ marginTop: 8 }}>
                          {(step.assertions || []).map((assertion, aIndex) => (
                            <Card key={aIndex} size="small" style={{ marginBottom: 8 }}>
                              {/* Row 1: Type select + Field input */}
                              <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                                <Select
                                  style={{ width: 140 }}
                                  value={assertion.type}
                                  onChange={(v) => handleAssertionChange(index, aIndex, 'type', v)}
                                  options={ASSERTION_TYPES}
                                />
                                <Input
                                  style={{ flex: 1 }}
                                  placeholder="字段路径 (如 $.data.id 或 status)"
                                  value={assertion.field}
                                  onChange={(e) =>
                                    handleAssertionChange(index, aIndex, 'field', e.target.value)
                                  }
                                />
                              </div>
                              {/* Row 2: Expected TextArea (full width) */}
                              <div style={{ marginBottom: 8 }}>
                                <Text type="secondary" style={{ fontSize: 12, marginBottom: 4, display: 'block' }}>
                                  期望值
                                </Text>
                                <TextArea
                                  autoSize={{ minRows: 1, maxRows: 4 }}
                                  style={{ fontFamily: 'monospace' }}
                                  placeholder='期望值 (支持 JSON 格式，如 ["8803278"] 或 200)'
                                  value={
                                    typeof assertion.expected === 'object'
                                      ? JSON.stringify(assertion.expected, null, 2)
                                      : String(assertion.expected ?? '')
                                  }
                                  onChange={(e) => {
                                    let value: unknown = e.target.value
                                    // Try to parse as JSON or number
                                    try {
                                      value = JSON.parse(e.target.value)
                                    } catch {
                                      // Keep as string
                                    }
                                    handleAssertionChange(index, aIndex, 'expected', value)
                                  }}
                                />
                              </div>
                              {/* Row 3: Delete button (right-aligned) */}
                              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                <Button
                                  type="text"
                                  danger
                                  size="small"
                                  icon={<DeleteOutlined />}
                                  onClick={() => handleRemoveAssertion(index, aIndex)}
                                >
                                  删除
                                </Button>
                              </div>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
                          暂无断言
                        </Text>
                      )}
                    </div>

                    {/* Selected API Info */}
                    {step.apiId && (
                      <div>
                        <Divider style={{ margin: '12px 0' }} />
                        <Text type="secondary">
                          <ApiOutlined style={{ marginRight: 4 }} />
                          {(() => {
                            const selectedApi = (apis || []).find((a) => a.id === step.apiId)
                            if (!selectedApi) return '未找到 API'
                            return `${selectedApi.api.method} ${selectedApi.api.endpoint}`
                          })()}
                        </Text>
                      </div>
                    )}
                  </Space>
                </Panel>
              ))}
            </Collapse>
          )}
        </Card>
      </Form>
    </Modal>
  )
}
