/**
 * Assertion Result Component
 *
 * Displays assertion outcome with expected/actual diff
 */

import React from 'react'
import { Tag, Typography } from 'antd'
import { CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { AssertionResult as AssertionResultType } from '../../../shared/types'

const { Text } = Typography

interface AssertionResultProps {
  result: AssertionResultType
}

export const AssertionResult: React.FC<AssertionResultProps> = ({ result }) => {
  const { t } = useTranslation()

  return (
    <div
      style={{
        padding: '8px 12px',
        borderRadius: 4,
        backgroundColor: result.passed ? '#f6ffed' : '#fff2f0',
        border: `1px solid ${result.passed ? '#b7eb8f' : '#ffccc7'}`,
        marginBottom: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
        {result.passed ? (
          <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 8 }} />
        ) : (
          <CloseCircleOutlined style={{ color: '#ff4d4f', marginRight: 8 }} />
        )}
        <Tag color={result.passed ? 'success' : 'error'}>
          {result.assertion.type}
        </Tag>
        <Text code style={{ fontSize: 12 }}>
          {result.assertion.field}
        </Text>
      </div>

      <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
        <div style={{ flex: 1 }}>
          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 2 }}>
            {t('testCase.expected')}
          </Text>
          <pre
            style={{
              margin: 0,
              padding: 4,
              backgroundColor: '#fafafa',
              borderRadius: 2,
              fontSize: 11,
              maxHeight: 60,
              overflow: 'auto',
              wordBreak: 'break-all',
            }}
          >
            {JSON.stringify(result.assertion.expected, null, 2)}
          </pre>
        </div>

        <div style={{ flex: 1 }}>
          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 2 }}>
            {t('testCase.actual')}
          </Text>
          <pre
            style={{
              margin: 0,
              padding: 4,
              backgroundColor: result.passed ? '#fafafa' : '#fff1f0',
              borderRadius: 2,
              fontSize: 11,
              maxHeight: 60,
              overflow: 'auto',
              wordBreak: 'break-all',
              color: result.passed ? 'inherit' : '#ff4d4f',
            }}
          >
            {result.actual !== undefined ? JSON.stringify(result.actual, null, 2) : 'undefined'}
          </pre>
        </div>
      </div>

      {result.error && (
        <div style={{ marginTop: 8 }}>
          <Text type="danger" style={{ fontSize: 12 }}>
            {result.error}
          </Text>
        </div>
      )}
    </div>
  )
}

export default AssertionResult
