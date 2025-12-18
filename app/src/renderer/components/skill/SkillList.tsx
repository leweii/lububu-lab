import { Empty, Spin, Input, Typography } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import SkillCard from './SkillCard'
import type { SkillDefinition } from '../../../shared/types/skill'

const { Text } = Typography

interface SkillListProps {
  skills: SkillDefinition[]
  loading?: boolean
  selectedSkillId?: string | null
  searchValue?: string
  onSearch?: (value: string) => void
  onSelect?: (skill: SkillDefinition) => void
  onEdit?: (skill: SkillDefinition) => void
  onDelete?: (skill: SkillDefinition) => void
  onTest?: (skill: SkillDefinition) => void
  onCallInAgent?: (skill: SkillDefinition) => void
}

export default function SkillList({
  skills,
  loading,
  selectedSkillId,
  searchValue,
  onSearch,
  onSelect,
  onEdit,
  onDelete,
  onTest,
  onCallInAgent,
}: SkillListProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '0 0 12px 0' }}>
        <Input
          placeholder="搜索API..."
          prefix={<SearchOutlined />}
          value={searchValue}
          onChange={(e) => onSearch?.(e.target.value)}
          allowClear
        />
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Spin />
          </div>
        ) : skills.length === 0 ? (
          <Empty
            description={
              searchValue ? (
                <Text type="secondary">没有匹配的API</Text>
              ) : (
                <Text type="secondary">暂无API</Text>
              )
            }
          />
        ) : (
          skills.map((skill) => (
            <SkillCard
              key={skill.id}
              skill={skill}
              selected={skill.id === selectedSkillId}
              onSelect={onSelect}
              onEdit={onEdit}
              onDelete={onDelete}
              onTest={onTest}
              onCallInAgent={onCallInAgent}
            />
          ))
        )}
      </div>

      <div style={{ padding: '12px 0 0 0', borderTop: '1px solid #f0f0f0' }}>
        <Text type="secondary" style={{ fontSize: 12 }}>
          共 {skills.length} 个API
        </Text>
      </div>
    </div>
  )
}
