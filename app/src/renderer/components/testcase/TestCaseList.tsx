/**
 * Test Case List Component
 *
 * Displays a list of test cases with filtering, selection, and multi-select support
 */

import React, { useEffect, useState } from 'react'
import { List, Input, Button, Space, Empty, Spin, Dropdown, message, Modal } from 'antd'
import {
  SearchOutlined,
  PlusOutlined,
  DeleteOutlined,
  MoreOutlined,
  ExperimentOutlined,
  MergeCellsOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useTestCaseStore } from '../../stores/useTestCaseStore'
import type { TestCaseDefinition } from '../../../shared/types'

interface TestCaseListProps {
  onSelect?: (testCase: TestCaseDefinition) => void
  onCreateNew?: () => void
  onGenerate?: () => void
}

export const TestCaseList: React.FC<TestCaseListProps> = ({
  onSelect,
  onCreateNew,
  onGenerate,
}) => {
  const { t } = useTranslation()
  const {
    testCases,
    selectedTestCase,
    selectedTestCaseIds,
    loading,
    loadTestCases,
    selectTestCase,
    toggleSelectTestCase,
    clearSelection,
    combineSelectedTestCases,
    deleteTestCase,
  } = useTestCaseStore()

  const [searchText, setSearchText] = useState('')
  const [combineModalVisible, setCombineModalVisible] = useState(false)
  const [combineName, setCombineName] = useState('')

  useEffect(() => {
    loadTestCases()
  }, [])

  const handleSearch = (value: string) => {
    setSearchText(value)
    // Simple client-side search
    loadTestCases({ search: value || undefined })
  }

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const success = await deleteTestCase(id)
    if (success) {
      message.success(t('message.deleteSuccess'))
    }
  }

  const handleClick = (tc: TestCaseDefinition, e: React.MouseEvent) => {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
    const isToggle = isMac ? e.metaKey : e.ctrlKey
    const isRange = e.shiftKey

    if (isToggle) {
      toggleSelectTestCase(tc.id, 'toggle')
    } else if (isRange) {
      toggleSelectTestCase(tc.id, 'range')
    } else {
      toggleSelectTestCase(tc.id, 'single')
      selectTestCase(tc.id)
      onSelect?.(tc)
    }
  }

  const handleCombine = async () => {
    if (!combineName.trim()) {
      message.warning(t('testCase.enterName'))
      return
    }
    const result = await combineSelectedTestCases(combineName.trim())
    if (result) {
      message.success(t('testCase.combineSuccess'))
      setCombineModalVisible(false)
      setCombineName('')
      selectTestCase(result.id)
      onSelect?.(result)
    }
  }

  const getContextMenuItems = (tc: TestCaseDefinition) => {
    const items = [
      {
        key: 'delete',
        label: t('common.delete'),
        icon: <DeleteOutlined />,
        danger: true,
        onClick: (info: { domEvent: React.MouseEvent }) => {
          info.domEvent.stopPropagation()
          handleDelete(tc.id, info.domEvent)
        },
      },
    ]

    // Add combine option if multiple items selected
    if (selectedTestCaseIds.length >= 2 && selectedTestCaseIds.includes(tc.id)) {
      items.unshift({
        key: 'combine',
        label: t('testCase.combineSelected', { count: selectedTestCaseIds.length }),
        icon: <MergeCellsOutlined />,
        danger: false,
        onClick: (info: { domEvent: React.MouseEvent }) => {
          info.domEvent.stopPropagation()
          setCombineName(`Combined Test Case (${selectedTestCaseIds.length} cases)`)
          setCombineModalVisible(true)
        },
      })
    }

    return items
  }

  const isSelected = (id: string) => selectedTestCaseIds.includes(id)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div style={{ padding: '16px', borderBottom: '1px solid #f0f0f0', flexShrink: 0 }}>
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>{t('testCase.title')}</span>
            <Space size="small">
              <Button
                type="primary"
                size="small"
                style={{ backgroundColor: '#722ed1' }}
                icon={<ExperimentOutlined />}
                onClick={onGenerate}
              >
                {t('caseGenerator.title')}
              </Button>
              <Button
                type="primary"
                size="small"
                icon={<PlusOutlined />}
                onClick={onCreateNew}
              >
                {t('testCase.new')}
              </Button>
            </Space>
          </Space>
          <Input
            placeholder={t('testCase.searchTestCases')}
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => handleSearch(e.target.value)}
            allowClear
          />
        </Space>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflow: 'auto', overscrollBehavior: 'contain' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Spin />
          </div>
        ) : testCases.length === 0 ? (
          <Empty
            description={t('testCase.noTestCases')}
            style={{ padding: 40 }}
          >
            <Button type="primary" icon={<PlusOutlined />} onClick={onCreateNew}>
              {t('testCase.createFirst')}
            </Button>
          </Empty>
        ) : (
          <List
            dataSource={testCases}
            split={false}
            renderItem={(tc) => (
              <Dropdown
                menu={{ items: getContextMenuItems(tc) }}
                trigger={['contextMenu']}
              >
                <div
                  style={{
                    padding: '8px 12px',
                    cursor: 'pointer',
                    backgroundColor: isSelected(tc.id)
                      ? '#e6f4ff'
                      : selectedTestCase?.id === tc.id
                        ? '#f5f5f5'
                        : undefined,
                    borderBottom: '1px solid #f0f0f0',
                    borderLeft: isSelected(tc.id) ? '3px solid #1890ff' : '3px solid transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                  onClick={(e) => handleClick(tc, e)}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}>
                      <span style={{
                        fontWeight: 500,
                        fontSize: 13,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        flex: 1,
                        minWidth: 0,
                      }}>
                        {tc.name}
                      </span>
                      <span style={{ fontSize: 11, color: '#999', marginLeft: 8, flexShrink: 0 }}>{t('testCase.stepsCount', { count: tc.steps.length })}</span>
                    </div>
                  </div>
                  <Dropdown
                    menu={{ items: getContextMenuItems(tc) }}
                    trigger={['click']}
                  >
                    <Button
                      type="text"
                      size="small"
                      icon={<MoreOutlined />}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </Dropdown>
                </div>
              </Dropdown>
            )}
          />
        )}
      </div>

      {/* Selection info bar */}
      {selectedTestCaseIds.length > 1 && (
        <div style={{
          padding: '8px 16px',
          borderTop: '1px solid #f0f0f0',
          backgroundColor: '#fafafa',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <span style={{ fontSize: 12, color: '#666' }}>
            {t('testCase.selectedCount', { count: selectedTestCaseIds.length })}
          </span>
          <Space size="small">
            <Button size="small" onClick={clearSelection}>
              {t('common.cancel')}
            </Button>
            <Button
              size="small"
              type="primary"
              icon={<MergeCellsOutlined />}
              onClick={() => {
                setCombineName(`Combined Test Case (${selectedTestCaseIds.length} cases)`)
                setCombineModalVisible(true)
              }}
            >
              {t('testCase.combine')}
            </Button>
          </Space>
        </div>
      )}

      {/* Combine Modal */}
      <Modal
        title={t('testCase.combineTitle')}
        open={combineModalVisible}
        onOk={handleCombine}
        onCancel={() => {
          setCombineModalVisible(false)
          setCombineName('')
        }}
        okText={t('testCase.combine')}
        cancelText={t('common.cancel')}
      >
        <div style={{ marginBottom: 16 }}>
          <p style={{ marginBottom: 8 }}>{t('testCase.combineDescription', { count: selectedTestCaseIds.length })}</p>
          <Input
            placeholder={t('testCase.combinedName')}
            value={combineName}
            onChange={(e) => setCombineName(e.target.value)}
            autoFocus
          />
        </div>
      </Modal>
    </div>
  )
}
