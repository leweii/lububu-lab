import { Drawer, Descriptions, Tag, Typography, Table, Space, Button, Empty } from 'antd'
import { EditOutlined, PlayCircleOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import type { SkillDefinition, SkillParameter } from '../../../shared/types/skill'

const { Text, Paragraph } = Typography

interface SkillDetailPanelProps {
  skill: SkillDefinition | null
  onClose: () => void
  onEdit?: (skill: SkillDefinition) => void
  onTest?: (skill: SkillDefinition) => void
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

export default function SkillDetailPanel({
  skill,
  onClose,
  onEdit,
  onTest,
}: SkillDetailPanelProps) {
  const paramColumns: ColumnsType<SkillParameter> = [
    {
      title: '名称',
      dataIndex: 'name',
      width: 120,
    },
    {
      title: '类型',
      dataIndex: 'type',
      width: 80,
      render: (type) => <Tag>{type}</Tag>,
    },
    {
      title: '位置',
      dataIndex: 'in',
      width: 80,
      render: (loc) => <Tag color="blue">{loc}</Tag>,
    },
    {
      title: '必填',
      dataIndex: 'required',
      width: 60,
      render: (required) =>
        required ? <Tag color="red">是</Tag> : <Tag>否</Tag>,
    },
    {
      title: '描述',
      dataIndex: 'description',
      ellipsis: true,
    },
  ]

  return (
    <Drawer
      title="API详情"
      open={!!skill}
      onClose={onClose}
      width={600}
      extra={
        skill && (
          <Space>
            <Button icon={<PlayCircleOutlined />} onClick={() => onTest?.(skill)}>
              测试
            </Button>
            <Button type="primary" icon={<EditOutlined />} onClick={() => onEdit?.(skill)}>
              编辑
            </Button>
          </Space>
        )
      }
    >
      {skill ? (
        <div>
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="名称">{skill.name}</Descriptions.Item>
            <Descriptions.Item label="方法">
              <Tag color={methodColors[skill.api.method]}>{skill.api.method}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="端点">
              <Text code copyable>
                {skill.api.endpoint}
              </Text>
            </Descriptions.Item>
            <Descriptions.Item label="分类">
              {skill.category ? <Tag>{skill.category}</Tag> : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="描述">
              <Paragraph style={{ margin: 0 }}>
                {skill.description || '无描述'}
              </Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="成功状态码">
              <Space>
                {skill.response.successCodes.map((code) => (
                  <Tag key={code} color="green">
                    {code}
                  </Tag>
                ))}
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {new Date(skill.createdAt).toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label="更新时间">
              {new Date(skill.updatedAt).toLocaleString()}
            </Descriptions.Item>
          </Descriptions>

          {skill.api.headers && Object.keys(skill.api.headers).length > 0 && (
            <div style={{ marginTop: 24 }}>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                请求头
              </Text>
              <Descriptions column={1} bordered size="small">
                {Object.entries(skill.api.headers).map(([key, value]) => (
                  <Descriptions.Item key={key} label={key}>
                    <Text code>{value}</Text>
                  </Descriptions.Item>
                ))}
              </Descriptions>
            </div>
          )}

          <div style={{ marginTop: 24 }}>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>
              参数 ({skill.parameters.length})
            </Text>
            {skill.parameters.length > 0 ? (
              <Table
                columns={paramColumns}
                dataSource={skill.parameters}
                rowKey="name"
                size="small"
                pagination={false}
              />
            ) : (
              <Text type="secondary">无参数</Text>
            )}
          </div>

          {skill.response.keyFields.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                关键响应字段
              </Text>
              <Space wrap>
                {skill.response.keyFields.map((field) => (
                  <Tag key={field}>{field}</Tag>
                ))}
              </Space>
            </div>
          )}
        </div>
      ) : (
        <Empty description="请选择一个API" />
      )}
    </Drawer>
  )
}
