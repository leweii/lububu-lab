/**
 * Execution Detail Component
 *
 * Displays full execution result with steps
 */

import React from 'react'
import {
  Card,
  Typography,
  Space,
  Tag,
  Descriptions,
  Button,
  Popconfirm,
  Empty,
} from 'antd'
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  LoadingOutlined,
  ClockCircleOutlined,
  PlayCircleOutlined,
  DeleteOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { StepResultCard } from './StepResultCard'
import type { ExecutionResult } from '../../../shared/types'

const { Title, Text } = Typography

interface ExecutionDetailProps {
  execution: ExecutionResult
  onRerun?: () => void
  onDelete?: () => void
  rerunning?: boolean
}

export const ExecutionDetail: React.FC<ExecutionDetailProps> = ({
  execution,
  onRerun,
  onDelete,
  rerunning,
}) => {
  const { t } = useTranslation()

  const getStatusIcon = () => {
    switch (execution.status) {
      case 'pending':
        return <ClockCircleOutlined style={{ color: '#8c8c8c' }} />
      case 'running':
        return <LoadingOutlined style={{ color: '#1890ff' }} spin />
      case 'passed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />
      case 'failed':
        return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
    }
  }

  const getStatusTag = () => {
    switch (execution.status) {
      case 'pending':
        return <Tag>{t('testCase.pending')}</Tag>
      case 'running':
        return (
          <Tag color="processing" icon={<LoadingOutlined spin />}>
            {t('testCase.running')}
          </Tag>
        )
      case 'passed':
        return (
          <Tag color="success" icon={<CheckCircleOutlined />}>
            {t('testCase.passed')}
          </Tag>
        )
      case 'failed':
        return (
          <Tag color="error" icon={<CloseCircleOutlined />}>
            {t('testCase.failed')}
          </Tag>
        )
    }
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString()
  }

  const formatDuration = (duration: number) => {
    if (duration < 1000) return `${duration}ms`
    if (duration < 60000) return `${(duration / 1000).toFixed(1)}s`
    return `${Math.floor(duration / 60000)}m ${Math.round((duration % 60000) / 1000)}s`
  }

  const passedSteps = execution.steps.filter((s) => s.status === 'passed').length
  const failedSteps = execution.steps.filter((s) => s.status === 'failed').length
  const totalAssertions = execution.steps.reduce((sum, s) => sum + s.assertions.length, 0)
  const passedAssertions = execution.steps.reduce(
    (sum, s) => sum + s.assertions.filter((a) => a.passed).length,
    0
  )

  return (
    <div style={{ padding: 16, height: '100%', overflow: 'auto' }}>
      {/* Header */}
      <Card size="small" style={{ marginBottom: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <Space direction="vertical" size={8}>
            <Space>
              {getStatusIcon()}
              <Title level={5} style={{ margin: 0 }}>
                {execution.testCaseName}
              </Title>
              {getStatusTag()}
            </Space>
            {execution.environment && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {execution.environment}
              </Text>
            )}
          </Space>
          <Space>
            <Button
              icon={<PlayCircleOutlined />}
              onClick={onRerun}
              loading={rerunning}
            >
              {t('execution.rerun')}
            </Button>
            <Popconfirm
              title={t('confirm.deleteTitle')}
              description={t('execution.confirmDelete')}
              onConfirm={onDelete}
              okText={t('common.yes')}
              cancelText={t('common.no')}
            >
              <Button icon={<DeleteOutlined />} danger>
                {t('common.delete')}
              </Button>
            </Popconfirm>
          </Space>
        </div>
      </Card>

      {/* Summary */}
      <Card size="small" title={t('execution.summary')} style={{ marginBottom: 16 }}>
        <Descriptions size="small" column={2}>
          <Descriptions.Item label={t('testCase.duration')}>
            {formatDuration(execution.duration)}
          </Descriptions.Item>
          <Descriptions.Item label={t('execution.startedAt')}>
            {formatDate(execution.startedAt)}
          </Descriptions.Item>
          <Descriptions.Item label={t('testCase.steps')}>
            <Space>
              <Text type="success">{passedSteps}</Text>
              <Text type="secondary">/</Text>
              <Text type={failedSteps > 0 ? 'danger' : 'secondary'}>{failedSteps}</Text>
              <Text type="secondary">/ {execution.steps.length}</Text>
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label={t('testCase.assertions')}>
            {totalAssertions > 0 ? (
              <Text type={passedAssertions === totalAssertions ? 'success' : 'danger'}>
                {passedAssertions} / {totalAssertions}
              </Text>
            ) : (
              <Text type="secondary">-</Text>
            )}
          </Descriptions.Item>
          {execution.finishedAt && (
            <Descriptions.Item label={t('execution.finishedAt')}>
              {formatDate(execution.finishedAt)}
            </Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      {/* Steps */}
      <Card size="small" title={`${t('testCase.steps')} (${execution.steps.length})`}>
        {execution.steps.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={t('execution.noSteps')}
          />
        ) : (
          execution.steps.map((step, index) => (
            <StepResultCard
              key={index}
              step={step}
              stepNumber={index + 1}
            />
          ))
        )}
      </Card>
    </div>
  )
}

export default ExecutionDetail
