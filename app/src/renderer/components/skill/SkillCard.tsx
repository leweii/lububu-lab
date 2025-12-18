import { Card, Tag, Typography, Space, Dropdown, Button } from 'antd'
import { MoreOutlined, EditOutlined, DeleteOutlined, PlayCircleOutlined, RobotOutlined } from '@ant-design/icons'
import type { MenuProps } from 'antd'
import type { SkillDefinition } from '../../../shared/types/skill'

const { Text, Paragraph } = Typography

interface SkillCardProps {
  skill: SkillDefinition
  selected?: boolean
  onSelect?: (skill: SkillDefinition) => void
  onEdit?: (skill: SkillDefinition) => void
  onDelete?: (skill: SkillDefinition) => void
  onTest?: (skill: SkillDefinition) => void
  onCallInAgent?: (skill: SkillDefinition) => void
}

const methodColors: Record<string, string> = {
  GET: 'green',
  POST: 'blue',
  PUT: 'orange',
  DELETE: 'red',
  PATCH: 'purple',
  HEAD: 'default',
  OPTIONS: 'default',
}

export default function SkillCard({
  skill,
  selected,
  onSelect,
  onEdit,
  onDelete,
  onTest,
  onCallInAgent,
}: SkillCardProps) {
  const menuItems: MenuProps['items'] = [
    {
      key: 'edit',
      icon: <EditOutlined />,
      label: '编辑',
      onClick: () => onEdit?.(skill),
    },
    {
      key: 'test',
      icon: <PlayCircleOutlined />,
      label: '测试',
      onClick: () => onTest?.(skill),
    },
    {
      key: 'agent',
      icon: <RobotOutlined />,
      label: '在Agent中调用',
      onClick: () => onCallInAgent?.(skill),
    },
    {
      type: 'divider',
    },
    {
      key: 'delete',
      icon: <DeleteOutlined />,
      label: '删除',
      danger: true,
      onClick: () => onDelete?.(skill),
    },
  ]

  return (
    <Card
      size="small"
      hoverable
      onClick={() => onSelect?.(skill)}
      style={{
        marginBottom: 8,
        borderColor: selected ? '#1890ff' : undefined,
        backgroundColor: selected ? '#e6f7ff' : undefined,
      }}
      styles={{
        body: { padding: '12px 16px' }
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Space size={8} style={{ marginBottom: 4 }}>
            <Tag color={methodColors[skill.api.method] || 'default'}>
              {skill.api.method}
            </Tag>
            <Text strong ellipsis style={{ maxWidth: 200 }}>
              {skill.name}
            </Text>
          </Space>
          <Paragraph
            type="secondary"
            ellipsis={{ rows: 2 }}
            style={{ marginBottom: 4, fontSize: 12 }}
          >
            {skill.description || '无描述'}
          </Paragraph>
          <Text type="secondary" code style={{ fontSize: 11 }}>
            {skill.api.endpoint}
          </Text>
        </div>
        <Dropdown menu={{ items: menuItems }} trigger={['click']}>
          <Button
            type="text"
            size="small"
            icon={<MoreOutlined />}
            onClick={(e) => e.stopPropagation()}
          />
        </Dropdown>
      </div>
      {skill.category && (
        <div style={{ marginTop: 8 }}>
          <Tag>{skill.category}</Tag>
        </div>
      )}
    </Card>
  )
}
