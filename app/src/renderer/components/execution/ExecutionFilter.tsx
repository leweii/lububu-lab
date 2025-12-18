/**
 * Execution Filter Component
 *
 * Status filter, date range picker, search input
 */

import React from 'react'
import { Space, Select, DatePicker, Input, Button } from 'antd'
import {
  SearchOutlined,
  ClearOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { ExecutionFilter as FilterType } from '../../../shared/types'
import dayjs, { Dayjs } from 'dayjs'

const { RangePicker } = DatePicker

interface ExecutionFilterProps {
  filter: FilterType
  onChange: (filter: FilterType) => void
  onClear: () => void
}

export const ExecutionFilter: React.FC<ExecutionFilterProps> = ({
  filter,
  onChange,
  onClear,
}) => {
  const { t } = useTranslation()

  const statusOptions = [
    { value: 'passed', label: t('testCase.passed') },
    { value: 'failed', label: t('testCase.failed') },
    { value: 'running', label: t('testCase.running') },
    { value: 'pending', label: t('testCase.pending') },
  ]

  const handleStatusChange = (values: string[]) => {
    onChange({
      ...filter,
      status: values as FilterType['status'],
    })
  }

  const handleDateRangeChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    if (dates && dates[0] && dates[1]) {
      onChange({
        ...filter,
        startDate: dates[0].startOf('day').valueOf(),
        endDate: dates[1].endOf('day').valueOf(),
      })
    } else {
      onChange({
        ...filter,
        startDate: undefined,
        endDate: undefined,
      })
    }
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({
      ...filter,
      search: e.target.value || undefined,
    })
  }

  const hasActiveFilters =
    (filter.status && filter.status.length > 0) ||
    filter.startDate ||
    filter.endDate ||
    filter.search

  return (
    <Space wrap style={{ marginBottom: 16 }}>
      <Select
        mode="multiple"
        placeholder={t('execution.filterByStatus')}
        style={{ minWidth: 200 }}
        options={statusOptions}
        value={filter.status || []}
        onChange={handleStatusChange}
        allowClear
        maxTagCount={2}
      />

      <RangePicker
        placeholder={[t('execution.startDate'), t('execution.endDate')]}
        value={
          filter.startDate && filter.endDate
            ? [dayjs(filter.startDate), dayjs(filter.endDate)]
            : null
        }
        onChange={handleDateRangeChange}
        allowClear
      />

      <Input
        placeholder={t('execution.searchPlaceholder')}
        prefix={<SearchOutlined />}
        style={{ width: 200 }}
        value={filter.search || ''}
        onChange={handleSearchChange}
        allowClear
      />

      {hasActiveFilters && (
        <Button icon={<ClearOutlined />} onClick={onClear}>
          {t('execution.clearFilters')}
        </Button>
      )}
    </Space>
  )
}

export default ExecutionFilter
