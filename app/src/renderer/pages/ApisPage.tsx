import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Typography, Button, Modal, message, Layout } from 'antd'
import { PlusOutlined, ExclamationCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import {
  ApiList,
  CategorySidebar,
  ImportModal,
  ApiTestPanel,
  ApiDetailPanel,
  ApiEditorModal,
} from '../components/api'
import { CaseGeneratorModal } from '../components/testcase/CaseGeneratorModal'
import ResizableSider from '../components/ResizableSider'
import { useApiStore } from '../stores/useApiStore'
import { useAgentStore } from '../stores/useAgentStore'
import type { ApiDefinition } from '../../shared/types/api'

const { Title } = Typography
const { Content } = Layout

export default function ApisPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { setPendingMessage } = useAgentStore()

  const {
    apis,
    categories,
    totalCount,
    loading,
    filter,
    selectedApiId,
    importModalVisible,
    importLoading,
    importResult,
    testPanelVisible,
    testingApiId,
    setFilter,
    setSelectedApiId,
    setImportModalVisible,
    setTestPanelVisible,
    setTestingApiId,
    loadApis,
    loadCategories,
    createManyApis,
    deleteApi,
    updateApi,
    importFromFile,
    parseContent,
    parseCurl,
  } = useApiStore()

  const [detailVisible, setDetailVisible] = useState(false)
  const [caseGeneratorVisible, setCaseGeneratorVisible] = useState(false)
  const [generatingApiId, setGeneratingApiId] = useState<string | null>(null)
  const [editModalVisible, setEditModalVisible] = useState(false)
  const [editingApiId, setEditingApiId] = useState<string | null>(null)
  const [modal, contextHolder] = Modal.useModal()

  // Initial load
  useEffect(() => {
    loadApis()
    loadCategories()
  }, [])

  const selectedApi = apis.find((s) => s.id === selectedApiId) || null
  const testingApi = apis.find((s) => s.id === testingApiId) || null
  const editingApi = apis.find((s) => s.id === editingApiId) || null
  const categoryNames = categories.map((c) => c.category).filter((c): c is string => c !== null)

  const handleSelectApi = (api: ApiDefinition) => {
    setSelectedApiId(api.id)
    setDetailVisible(true)
  }

  const handleEditApi = (api: ApiDefinition) => {
    setEditingApiId(api.id)
    setEditModalVisible(true)
  }

  const handleDeleteApi = (api: ApiDefinition) => {
    modal.confirm({
      title: t('confirm.deleteTitle'),
      icon: <ExclamationCircleOutlined />,
      content: t('confirm.deleteApi', { name: api.name }),
      okText: t('common.delete'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      onOk: async () => {
        const success = await deleteApi(api.id)
        if (success) {
          message.success(t('message.deleteSuccess'))
        } else {
          message.error(t('message.deleteFailed'))
        }
      },
    })
  }

  const handleTestApi = (api: ApiDefinition) => {
    setTestingApiId(api.id)
    setTestPanelVisible(true)
  }

  const handleCallInAgent = (api: ApiDefinition) => {
    // Generate prompt message for calling this API
    const params = api.parameters
      .filter((p) => p.required)
      .map((p) => `${p.name}: <${p.description || p.type}>`)
      .join(', ')

    const promptMessage = params
      ? `Call ${api.name} (${params})`
      : `Call ${api.name}`

    setPendingMessage(promptMessage)
    navigate('/agent')
  }

  const handleGenerateTests = (api: ApiDefinition) => {
    setGeneratingApiId(api.id)
    setCaseGeneratorVisible(true)
  }

  const handleImportSuccess = (count: number) => {
    message.success(t('testCase.importSuccess', { count }))
    // Optionally navigate to TestCases page
    navigate('/test-cases')
  }

  const handleCategorySelect = (category: string | null) => {
    setFilter({ category })
  }

  const handleSearch = (search: string) => {
    setFilter({ search: search || undefined })
  }

  const handleImportConfirm = async (apis: Parameters<typeof createManyApis>[0]) => {
    await createManyApis(apis)
  }

  return (
    <Layout style={{ flex: 1, background: 'transparent', overflow: 'hidden' }}>
      {contextHolder}

      {/* Category Sidebar */}
      <ResizableSider storageKey="apis-categories" defaultWidth={320}>
        <div style={{ padding: '16px', borderBottom: '1px solid #f0f0f0', flexShrink: 0 }}>
          <span style={{ fontWeight: 600, fontSize: 15 }}>{t('common.categories')}</span>
        </div>
        <div style={{ flex: 1, overflow: 'auto', overscrollBehavior: 'contain' }}>
          <CategorySidebar
            categories={categories}
            totalCount={totalCount}
            selectedCategory={filter.category}
            onSelect={handleCategorySelect}
          />
        </div>
      </ResizableSider>

      {/* Main Content */}
      <Content style={{ position: 'relative', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
        }}>
          {/* Top Action Bar */}
          <div
            style={{
              marginBottom: 16,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexShrink: 0,
            }}
          >
            <Title level={4} style={{ margin: 0 }}>
              {t('api.title')}
            </Title>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setImportModalVisible(true)}
            >
              {t('api.importApi')}
            </Button>
          </div>

          {/* API List */}
          <div style={{ flex: 1, minHeight: 0 }}>
            <ApiList
              apis={apis}
              loading={loading}
              selectedApiId={selectedApiId}
              searchValue={filter.search}
              onSearch={handleSearch}
              onSelect={handleSelectApi}
              onEdit={handleEditApi}
              onDelete={handleDeleteApi}
              onTest={handleTestApi}
              onCallInAgent={handleCallInAgent}
            />
          </div>
        </div>
      </Content>

      {/* Detail Panel */}
      <ApiDetailPanel
        api={detailVisible ? selectedApi : null}
        onClose={() => setDetailVisible(false)}
        onEdit={handleEditApi}
        onTest={handleTestApi}
        onGenerateTests={handleGenerateTests}
      />

      {/* Import Modal */}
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

      {/* Test Panel */}
      <ApiTestPanel
        open={testPanelVisible}
        api={testingApi}
        onClose={() => {
          setTestPanelVisible(false)
          setTestingApiId(null)
        }}
      />

      {/* Case Generator Modal */}
      <CaseGeneratorModal
        visible={caseGeneratorVisible}
        onClose={() => {
          setCaseGeneratorVisible(false)
          setGeneratingApiId(null)
        }}
        apis={apis}
        preSelectedApiId={generatingApiId || undefined}
        onImportSuccess={handleImportSuccess}
      />

      {/* API Editor Modal */}
      <ApiEditorModal
        open={editModalVisible}
        api={editingApi}
        categories={categoryNames}
        onClose={() => {
          setEditModalVisible(false)
          setEditingApiId(null)
        }}
        onSave={updateApi}
      />
    </Layout>
  )
}
