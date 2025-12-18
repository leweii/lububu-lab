/**
 * Execution Stats Component
 *
 * Displays pass/fail counts and total executions
 */

import React from 'react'
import { Card, Statistic, Row, Col } from 'antd'
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExperimentOutlined,
  LoadingOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { ExecutionStats as StatsType } from '../../../shared/types'

interface ExecutionStatsProps {
  stats: StatsType
  loading?: boolean
}

export const ExecutionStats: React.FC<ExecutionStatsProps> = ({
  stats,
  loading,
}) => {
  const { t } = useTranslation()

  return (
    <Card size="small" style={{ marginBottom: 16 }}>
      <Row gutter={24} align="middle">
        <Col>
          <Statistic
            title={t('execution.total')}
            value={stats.total}
            prefix={<ExperimentOutlined />}
            loading={loading}
          />
        </Col>
        <Col>
          <Statistic
            title={t('testCase.passed')}
            value={stats.passed}
            valueStyle={{ color: '#52c41a' }}
            prefix={<CheckCircleOutlined />}
            loading={loading}
          />
        </Col>
        <Col>
          <Statistic
            title={t('testCase.failed')}
            value={stats.failed}
            valueStyle={{ color: '#ff4d4f' }}
            prefix={<CloseCircleOutlined />}
            loading={loading}
          />
        </Col>
        {stats.running > 0 && (
          <Col>
            <Statistic
              title={t('testCase.running')}
              value={stats.running}
              valueStyle={{ color: '#1890ff' }}
              prefix={<LoadingOutlined spin />}
              loading={loading}
            />
          </Col>
        )}
      </Row>
    </Card>
  )
}

export default ExecutionStats
