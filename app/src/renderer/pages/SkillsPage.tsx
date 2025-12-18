import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Typography, Button, Modal, message, Layout } from 'antd'
import { PlusOutlined, ExclamationCircleOutlined } from '@ant-design/icons'
import {
  SkillList,
  CategorySidebar,
  ImportModal,
  SkillTestPanel,
  SkillDetailPanel,
} from '../components/skill'
import { useSkillStore } from '../stores/useSkillStore'
import { useAgentStore } from '../stores/useAgentStore'
import type { SkillDefinition } from '../../shared/types/skill'

const { Title } = Typography
const { Sider, Content } = Layout

export default function SkillsPage() {
  const navigate = useNavigate()
  const { setPendingMessage } = useAgentStore()

  const {
    skills,
    categories,
    totalCount,
    loading,
    filter,
    selectedSkillId,
    importModalVisible,
    importLoading,
    importResult,
    testPanelVisible,
    testingSkillId,
    setFilter,
    setSelectedSkillId,
    setImportModalVisible,
    setTestPanelVisible,
    setTestingSkillId,
    loadSkills,
    loadCategories,
    createManySkills,
    deleteSkill,
    importFromFile,
    parseContent,
    parseCurl,
  } = useSkillStore()

  const [detailVisible, setDetailVisible] = useState(false)
  const [modal, contextHolder] = Modal.useModal()

  // 初始加载
  useEffect(() => {
    loadSkills()
    loadCategories()
  }, [])

  const selectedSkill = skills.find((s) => s.id === selectedSkillId) || null
  const testingSkill = skills.find((s) => s.id === testingSkillId) || null

  const handleSelectSkill = (skill: SkillDefinition) => {
    setSelectedSkillId(skill.id)
    setDetailVisible(true)
  }

  const handleEditSkill = (skill: SkillDefinition) => {
    // TODO: 打开编辑模态框
    message.info('编辑功能开发中')
  }

  const handleDeleteSkill = (skill: SkillDefinition) => {
    modal.confirm({
      title: '确认删除',
      icon: <ExclamationCircleOutlined />,
      content: `确定要删除 API "${skill.name}" 吗？此操作不可撤销。`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        const success = await deleteSkill(skill.id)
        if (success) {
          message.success('删除成功')
        } else {
          message.error('删除失败')
        }
      },
    })
  }

  const handleTestSkill = (skill: SkillDefinition) => {
    setTestingSkillId(skill.id)
    setTestPanelVisible(true)
  }

  const handleCallInAgent = (skill: SkillDefinition) => {
    // 生成调用该Skill的提示消息
    const params = skill.parameters
      .filter((p) => p.required)
      .map((p) => `${p.name}: <${p.description || p.type}>`)
      .join(', ')

    const promptMessage = params
      ? `调用 ${skill.name} (${params})`
      : `调用 ${skill.name}`

    setPendingMessage(promptMessage)
    navigate('/agent')
  }

  const handleCategorySelect = (category: string | null) => {
    setFilter({ category })
  }

  const handleSearch = (search: string) => {
    setFilter({ search: search || undefined })
  }

  const handleImportConfirm = async (skills: Parameters<typeof createManySkills>[0]) => {
    await createManySkills(skills)
  }

  return (
    <Layout style={{ height: '100%', background: 'transparent' }}>
      {contextHolder}

      {/* 分类侧边栏 */}
      <Sider
        width={200}
        style={{
          background: '#fff',
          borderRight: '1px solid #f0f0f0',
          overflow: 'auto',
        }}
      >
        <div style={{ padding: '16px 8px 8px 8px' }}>
          <Title level={5} style={{ margin: '0 8px 12px' }}>
            分类
          </Title>
          <CategorySidebar
            categories={categories}
            totalCount={totalCount}
            selectedCategory={filter.category}
            onSelect={handleCategorySelect}
          />
        </div>
      </Sider>

      {/* 主内容区 */}
      <Content style={{ padding: 24, overflow: 'auto' }}>
        {/* 顶部操作栏 */}
        <div
          style={{
            marginBottom: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Title level={4} style={{ margin: 0 }}>
            API库
          </Title>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setImportModalVisible(true)}
          >
            导入API
          </Button>
        </div>

        {/* Skill列表 */}
        <SkillList
          skills={skills}
          loading={loading}
          selectedSkillId={selectedSkillId}
          searchValue={filter.search}
          onSearch={handleSearch}
          onSelect={handleSelectSkill}
          onEdit={handleEditSkill}
          onDelete={handleDeleteSkill}
          onTest={handleTestSkill}
          onCallInAgent={handleCallInAgent}
        />
      </Content>

      {/* 详情面板 */}
      <SkillDetailPanel
        skill={detailVisible ? selectedSkill : null}
        onClose={() => setDetailVisible(false)}
        onEdit={handleEditSkill}
        onTest={handleTestSkill}
      />

      {/* 导入模态框 */}
      <ImportModal
        open={importModalVisible}
        loading={importLoading}
        parseResult={importResult}
        onClose={() => setImportModalVisible(false)}
        onImportFile={importFromFile}
        onParseContent={parseContent}
        onParseCurl={parseCurl}
        onConfirmImport={handleImportConfirm}
      />

      {/* 测试面板 */}
      <SkillTestPanel
        open={testPanelVisible}
        skill={testingSkill}
        onClose={() => {
          setTestPanelVisible(false)
          setTestingSkillId(null)
        }}
      />
    </Layout>
  )
}
