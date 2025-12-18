/**
 * Test Cases Page
 *
 * Main page for managing and executing test cases
 */

import { useState, useEffect } from 'react'
import { Layout, Typography, message } from 'antd'
import { useTranslation } from 'react-i18next'
import { TestCaseList, TestCaseDetail, CaseGeneratorModal, TestCaseEditorModal } from '../components/testcase'
import ResizableSider from '../components/ResizableSider'
import { useTestCaseStore } from '../stores/useTestCaseStore'
import type { ApiDefinition, TestCaseDefinition } from '../../shared/types'

const { Content } = Layout
const { Title } = Typography

export default function TestCasesPage() {
  const { t } = useTranslation()
  const {
    selectedTestCase,
    error,
    clearError,
    createTestCase,
    updateTestCase,
    loadTestCases,
  } = useTestCaseStore()

  const [apis, setApis] = useState<ApiDefinition[]>([])
  const [generatorVisible, setGeneratorVisible] = useState(false)
  const [editorVisible, setEditorVisible] = useState(false)
  const [editingTestCase, setEditingTestCase] = useState<TestCaseDefinition | null>(null)

  // Load APIs on mount
  useEffect(() => {
    const loadApis = async () => {
      try {
        const data = await window.api.api.list()
        setApis(data)
      } catch (err) {
        console.error('Failed to load APIs:', err)
      }
    }
    loadApis()
  }, [])

  // Show error messages
  useEffect(() => {
    if (error) {
      message.error(error)
      clearError()
    }
  }, [error])

  const handleCreateNew = () => {
    setEditingTestCase(null)
    setEditorVisible(true)
  }

  const handleEdit = () => {
    if (selectedTestCase) {
      setEditingTestCase(selectedTestCase)
      setEditorVisible(true)
    }
  }

  const handleEditorSave = async (testCaseData: Partial<TestCaseDefinition>): Promise<boolean> => {
    try {
      if (editingTestCase) {
        await updateTestCase(editingTestCase.id, testCaseData)
      } else {
        await createTestCase(testCaseData as Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>)
      }
      await loadTestCases()
      return true
    } catch (error) {
      message.error(error instanceof Error ? error.message : t('message.saveFailed'))
      return false
    }
  }

  const handleEditorClose = () => {
    setEditorVisible(false)
    setEditingTestCase(null)
  }

  return (
    <Layout style={{ flex: 1, background: '#fff', overflow: 'hidden' }}>
      {/* Left sidebar - Test case list */}
      <ResizableSider storageKey="testcases-list" defaultWidth={320}>
        <TestCaseList
          onCreateNew={handleCreateNew}
          onGenerate={() => setGeneratorVisible(true)}
        />
      </ResizableSider>

      {/* Main content - Test case detail */}
      <Content style={{ position: 'relative', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          overflow: 'auto',
          overscrollBehavior: 'contain',
        }}>
          {selectedTestCase ? (
            <TestCaseDetail
              testCase={selectedTestCase}
              onEdit={handleEdit}
            />
          ) : (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: '#999',
            }}>
              <div style={{ textAlign: 'center' }}>
                <Title level={4} type="secondary">
                  {t('testCase.selectToView')}
                </Title>
                <p>{t('testCase.orCreateNew')}</p>
              </div>
            </div>
          )}
        </div>
      </Content>

      {/* Case Generator Modal */}
      <CaseGeneratorModal
        visible={generatorVisible}
        onClose={() => setGeneratorVisible(false)}
        apis={apis}
      />

      {/* Test Case Editor Modal */}
      <TestCaseEditorModal
        visible={editorVisible}
        testCase={editingTestCase}
        apis={apis}
        onSave={handleEditorSave}
        onClose={handleEditorClose}
      />
    </Layout>
  )
}
