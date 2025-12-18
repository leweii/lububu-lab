/**
 * Executions Page
 *
 * Displays execution history with filtering, statistics, and detail view
 */

import { useState, useEffect, useCallback } from 'react'
import { Layout, Typography, Empty, message, Button, Popconfirm } from 'antd'
import { DeleteOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import {
  ExecutionHistoryList,
  ExecutionDetail,
  ExecutionStats,
} from '../components/execution'
import ResizableSider from '../components/ResizableSider'
import type { ExecutionResult, ExecutionStats as StatsType } from '../../shared/types'

const { Content } = Layout
const { Title } = Typography

export default function ExecutionsPage() {
  const { t } = useTranslation()
  const [selectedExecution, setSelectedExecution] = useState<ExecutionResult | null>(null)
  const [stats, setStats] = useState<StatsType>({ total: 0, passed: 0, failed: 0, running: 0, pending: 0 })
  const [statsLoading, setStatsLoading] = useState(true)
  const [rerunning, setRerunning] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const loadStats = useCallback(async () => {
    try {
      setStatsLoading(true)
      const result = await window.api.execution.getStats()
      setStats(result)
    } catch (error) {
      console.error('Failed to load stats:', error)
    } finally {
      setStatsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStats()
  }, [loadStats, refreshKey])

  const handleSelect = (execution: ExecutionResult) => {
    setSelectedExecution(execution)
  }

  const handleDelete = async (id: string) => {
    if (selectedExecution?.id === id) {
      setSelectedExecution(null)
    }
    loadStats()
  }

  const handleRerun = async (execution: ExecutionResult) => {
    try {
      setRerunning(true)
      // Get baseUrl from settings
      const targetConfig = (await window.api.settings.get('target_system_config')) as {
        baseUrl?: string
      } | null
      const baseUrl = targetConfig?.baseUrl || 'http://localhost:3000'

      const result = await window.api.testcase.execute(execution.testCaseId, {
        baseUrl,
        stopOnFailure: false,
      })

      if (result.status === 'passed') {
        message.success(t('testCase.passed'))
      } else {
        message.error(t('testCase.failed'))
      }

      // Refresh list and stats
      setRefreshKey((k) => k + 1)
      setSelectedExecution(result)
    } catch (error) {
      message.error(error instanceof Error ? error.message : t('execution.rerunFailed'))
    } finally {
      setRerunning(false)
    }
  }

  const handleDetailRerun = async () => {
    if (selectedExecution) {
      await handleRerun(selectedExecution)
    }
  }

  const handleDetailDelete = async () => {
    if (selectedExecution) {
      try {
        await window.api.execution.delete(selectedExecution.id)
        message.success(t('message.deleteSuccess'))
        setSelectedExecution(null)
        setRefreshKey((k) => k + 1)
        loadStats()
      } catch (error) {
        message.error(t('message.deleteFailed'))
      }
    }
  }

  const handleClearAll = async () => {
    try {
      await window.api.execution.deleteAll()
      message.success(t('execution.clearSuccess'))
      setSelectedExecution(null)
      setRefreshKey((k) => k + 1)
      loadStats()
    } catch (error) {
      message.error(t('message.deleteFailed'))
    }
  }

  return (
    <Layout style={{ flex: 1, background: '#fff', overflow: 'hidden' }}>
      {/* Left Panel - List */}
      <ResizableSider storageKey="executions-history" defaultWidth={320}>
        <div style={{ padding: '16px', borderBottom: '1px solid #f0f0f0', flexShrink: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>{t('execution.history')}</span>
            <Popconfirm
              title={t('confirm.deleteTitle')}
              description={t('execution.confirmClearAll')}
              onConfirm={handleClearAll}
              okText={t('common.yes')}
              cancelText={t('common.no')}
              okButtonProps={{ danger: true }}
            >
              <Button size="small" danger icon={<DeleteOutlined />}>
                {t('execution.clearAll')}
              </Button>
            </Popconfirm>
          </div>
        </div>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0', flexShrink: 0 }}>
          <ExecutionStats stats={stats} loading={statsLoading} />
        </div>
        <div style={{ flex: 1, overflow: 'auto', overscrollBehavior: 'contain' }}>
          <ExecutionHistoryList
            key={refreshKey}
            selectedExecutionId={selectedExecution?.id}
            onSelect={handleSelect}
            onDelete={handleDelete}
            onRerun={handleRerun}
          />
        </div>
      </ResizableSider>

      {/* Right Panel - Detail */}
      <Content style={{ position: 'relative', overflow: 'hidden', background: '#fafafa' }}>
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          overflow: 'auto',
          overscrollBehavior: 'contain',
        }}>
          {selectedExecution ? (
            <ExecutionDetail
              execution={selectedExecution}
              onRerun={handleDetailRerun}
              onDelete={handleDetailDelete}
              rerunning={rerunning}
            />
          ) : (
            <div
              style={{
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={t('execution.selectToView')}
              />
            </div>
          )}
        </div>
      </Content>
    </Layout>
  )
}
