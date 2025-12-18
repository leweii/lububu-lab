import { Menu, Badge, Typography } from 'antd'
import { AppstoreOutlined, FolderOutlined } from '@ant-design/icons'
import type { MenuProps } from 'antd'
import type { CategoryStats } from '../../../shared/types/skill'

const { Text } = Typography

interface CategorySidebarProps {
  categories: CategoryStats[]
  totalCount: number
  selectedCategory?: string | null
  onSelect?: (category: string | null) => void
}

export default function CategorySidebar({
  categories,
  totalCount,
  selectedCategory,
  onSelect,
}: CategorySidebarProps) {
  const menuItems: MenuProps['items'] = [
    {
      key: 'all',
      icon: <AppstoreOutlined />,
      label: (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>全部</span>
          <Badge count={totalCount} showZero color="#1890ff" />
        </div>
      ),
    },
    {
      type: 'divider',
    },
    ...categories.map((cat) => ({
      key: cat.category || 'uncategorized',
      icon: <FolderOutlined />,
      label: (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text ellipsis style={{ maxWidth: 120 }}>
            {cat.category || '未分类'}
          </Text>
          <Badge count={cat.count} showZero color="#d9d9d9" />
        </div>
      ),
    })),
  ]

  const selectedKey = selectedCategory === undefined
    ? 'all'
    : selectedCategory === null
      ? 'uncategorized'
      : selectedCategory

  const handleSelect: MenuProps['onSelect'] = ({ key }) => {
    if (key === 'all') {
      onSelect?.(undefined as unknown as string | null)
    } else if (key === 'uncategorized') {
      onSelect?.(null)
    } else {
      onSelect?.(key)
    }
  }

  return (
    <div style={{ height: '100%', overflow: 'auto' }}>
      <Menu
        mode="inline"
        selectedKeys={[selectedKey]}
        onSelect={handleSelect}
        items={menuItems}
        style={{ border: 'none' }}
      />
    </div>
  )
}
