/**
 * Execution History List Component
 *
 * Displays a paginated list of individual test case executions
 */

import React, { useEffect, useState, useRef } from 'react'
import { List, Tag, Typography, Space, Tooltip, Empty, Spin, Button, Popconfirm, message, Pagination } from 'antd'
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  LoadingOutlined,
  ClockCircleOutlined,
  ExperimentOutlined,
  DeleteOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { ExecutionResult, ExecutionFilter } from '../../../shared/types'

const { Text } = Typography

const DEFAULT_PAGE_SIZE = 20
const PAGE_SIZE_OPTIONS = ['10', '20', '50']
const PAGE_SIZE_STORAGE_KEY = 'execution-history-page-size'

interface ExecutionHistoryListProps {
  selectedExecutionId?: string | null
  onSelect?: (execution: ExecutionResult) => void
  filter?: ExecutionFilter
  onDelete?: (id: string) => void
  onRerun?: (execution: ExecutionResult) => void
}

export const ExecutionHistoryList: React.FC<ExecutionHistoryListProps> = ({
  selectedExecutionId,
  onSelect,
  filter,
  onDelete,
  onRerun,
}) => {
  const { t } = useTranslation()
  const [executions, setExecutions] = useState<ExecutionResult[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(() => {
    const stored = localStorage.getItem(PAGE_SIZE_STORAGE_KEY)
    return stored ? parseInt(stored, 10) : DEFAULT_PAGE_SIZE
  })
  const [refreshKey, setRefreshKey] = useState(0)

  // Track previous filter to detect changes and reset page
  const prevFilterRef = useRef<string>('')
  const filterKey = JSON.stringify(filter || {})

  // Load executions when page, pageSize, or filter changes
  useEffect(() => {
    let cancelled = false

    const loadData = async () => {
      try {
        setLoading(true)

        // Reset to page 1 if filter changed
        let currentPage = page
        if (prevFilterRef.current !== filterKey) {
          prevFilterRef.current = filterKey
          if (page !== 1) {
            setPage(1)
            currentPage = 1
          }
        }

        const paginatedFilter: ExecutionFilter = {
          ...filter,
          page: currentPage,
          pageSize: pageSize,
        }

        console.log('[ExecutionHistoryList] Loading with filter:', paginatedFilter)
        const result = await window.api.execution.listPaginated(paginatedFilter)
        console.log('[ExecutionHistoryList] Result:', result)

        if (!cancelled) {
          setExecutions(result.data)
          setTotal(result.total)
        }
      } catch (error) {
        console.error('[ExecutionHistoryList] Failed to load executions:', error)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadData()

    return () => {
      cancelled = true
    }
  }, [page, pageSize, filterKey, filter, refreshKey])

  const handlePageChange = (newPage: number, newPageSize?: number) => {
    if (newPageSize && newPageSize !== pageSize) {
      setPageSize(newPageSize)
      localStorage.setItem(PAGE_SIZE_STORAGE_KEY, String(newPageSize))
      setPage(1)
    } else {
      setPage(newPage)
    }
  }

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await window.api.execution.delete(id)
      message.success(t('message.deleteSuccess'))
      onDelete?.(id)
      // Trigger reload
      setRefreshKey(k => k + 1)
    } catch (error) {
      message.error(t('message.deleteFailed'))
    }
  }

  const handleRerun = (execution: ExecutionResult, e: React.MouseEvent) => {
    e.stopPropagation()
    onRerun?.(execution)
  }

  const getStatusIcon = (status: ExecutionResult['status']) => {
    switch (status) {
      case 'pending':
        return <ClockCircleOutlined style={{ color: '#8c8c8c' }} />
      case 'running':
        return <LoadingOutlined style={{ color: '#1890ff' }} spin />
      case 'passed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />
      case 'failed':
        return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
      default:
        return <ExperimentOutlined />
    }
  }

  const getStatusTag = (status: ExecutionResult['status']) => {
    switch (status) {
      case 'pending':
        return <Tag>{t('testCase.pending')}</Tag>
      case 'running':
        return <Tag color="processing" icon={<LoadingOutlined spin />}>{t('testCase.running')}</Tag>
      case 'passed':
        return <Tag color="success" icon={<CheckCircleOutlined />}>{t('testCase.passed')}</Tag>
      case 'failed':
        return <Tag color="error" icon={<CloseCircleOutlined />}>{t('testCase.failed')}</Tag>
      default:
        return <Tag>{status}</Tag>
    }
  }

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp)
    return date.toLocaleString()
  }

  const formatDuration = (duration: number) => {
    if (duration < 1000) return `${duration}ms`
    if (duration < 60000) return `${(duration / 1000).toFixed(1)}s`
    return `${Math.floor(duration / 60000)}m ${Math.round((duration % 60000) / 1000)}s`
  }

  if (loading && executions.length === 0) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
        <Spin />
      </div>
    )
  }

  if (!loading && executions.length === 0) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={t('execution.noExecutions')}
        style={{ padding: 24 }}
      />
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ flex: 1, overflow: 'auto', position: 'relative' }}>
        {loading && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(255,255,255,0.7)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10,
          }}>
            <Spin />
          </div>
        )}
        <List
          dataSource={executions}
          renderItem={(execution) => {
            const isSelected = execution.id === selectedExecutionId

            return (
              <List.Item
                onClick={() => onSelect?.(execution)}
                style={{
                  cursor: onSelect ? 'pointer' : 'default',
                  backgroundColor: isSelected ? '#e6f4ff' : undefined,
                  padding: '8px 12px',
                  borderBottom: '1px solid #f0f0f0',
                }}
              >
                <div style={{ width: '100%' }}>
                  {/* Header row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                      {getStatusIcon(execution.status)}
                      <Text strong ellipsis={{ tooltip: execution.testCaseName }} style={{ fontSize: 13 }}>
                        {execution.testCaseName}
                      </Text>
                    </div>
                    <Space size={4} style={{ flexShrink: 0 }}>
                      {getStatusTag(execution.status)}
                      <Tooltip title={t('execution.rerun')}>
                        <Button
                          type="text"
                          size="small"
                          icon={<PlayCircleOutlined />}
                          onClick={(e) => handleRerun(execution, e)}
                        />
                      </Tooltip>
                      <Popconfirm
                        title={t('confirm.deleteTitle')}
                        description={t('execution.confirmDelete')}
                        onConfirm={(e) => handleDelete(execution.id, e as unknown as React.MouseEvent)}
                        onCancel={(e) => e?.stopPropagation()}
                        okText={t('common.yes')}
                        cancelText={t('common.no')}
                      >
                        <Tooltip title={t('common.delete')}>
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </Tooltip>
                      </Popconfirm>
                    </Space>
                  </div>

                  {/* Stats row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {formatDuration(execution.duration)}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {formatDate(execution.startedAt)}
                    </Text>
                  </div>
                </div>
              </List.Item>
            )
          }}
        />
      </div>

      {/* Pagination controls */}
      {total > 0 && (
        <div style={{
          padding: '12px 16px',
          borderTop: '1px solid #f0f0f0',
          background: '#fff',
          flexShrink: 0,
        }}>
          <Pagination
            current={page}
            total={total}
            pageSize={pageSize}
            onChange={handlePageChange}
            onShowSizeChange={handlePageChange}
            showSizeChanger
            showTotal={(total) => t('pagination.total', { total })}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            size="small"
            style={{ textAlign: 'center' }}
          />
        </div>
      )}
    </div>
  )
}

export default ExecutionHistoryList
