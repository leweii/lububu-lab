import { useState, useRef, useEffect, useCallback } from 'react'
import { Input, Button, Space, Popover, List, Typography, Tag } from 'antd'
import { SendOutlined, LoadingOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { SkillDefinition } from '../../../shared/types/skill'

const { TextArea } = Input
const { Text } = Typography

interface MentionInputProps {
  onSend: (message: string) => void
  disabled?: boolean
  loading?: boolean
  initialValue?: string
}

interface MentionOption {
  id: string
  name: string
  description: string
  method: string
}

export default function MentionInput({
  onSend,
  disabled = false,
  loading = false,
  initialValue = '',
}: MentionInputProps) {
  const { t } = useTranslation()
  const [value, setValue] = useState(initialValue)
  const [mentionOpen, setMentionOpen] = useState(false)
  const [mentionSearch, setMentionSearch] = useState('')
  const [mentionOptions, setMentionOptions] = useState<MentionOption[]>([])
  const [mentionStartPos, setMentionStartPos] = useState(-1)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Update value when initialValue changes
  useEffect(() => {
    if (initialValue) {
      setValue(initialValue)
    }
  }, [initialValue])

  // Focus input when enabled
  useEffect(() => {
    if (!disabled && !loading) {
      inputRef.current?.focus()
    }
  }, [disabled, loading])

  // Load skills for mention autocomplete
  const loadSkills = useCallback(async (search: string) => {
    try {
      const skills: SkillDefinition[] = await window.api.skill.list({ search: search || undefined })
      setMentionOptions(
        skills.slice(0, 8).map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description,
          method: s.api.method,
        }))
      )
    } catch (error) {
      console.error('Failed to load skills for mention:', error)
      setMentionOptions([])
    }
  }, [])

  // Handle mention search
  useEffect(() => {
    if (mentionOpen) {
      loadSkills(mentionSearch)
    }
  }, [mentionOpen, mentionSearch, loadSkills])

  const handleSend = () => {
    const trimmed = value.trim()
    if (trimmed && !disabled && !loading) {
      onSend(trimmed)
      setValue('')
      setMentionOpen(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (mentionOpen) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => Math.min(prev + 1, mentionOptions.length - 1))
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => Math.max(prev - 1, 0))
        return
      }
      if (e.key === 'Enter' && mentionOptions.length > 0) {
        e.preventDefault()
        selectMention(mentionOptions[selectedIndex])
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setMentionOpen(false)
        return
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value
    const cursorPos = e.target.selectionStart || 0
    setValue(newValue)

    // Detect @ mention trigger
    const textBeforeCursor = newValue.slice(0, cursorPos)
    const atMatch = textBeforeCursor.match(/@([^\s@]*)$/)

    if (atMatch) {
      setMentionOpen(true)
      setMentionSearch(atMatch[1])
      setMentionStartPos(cursorPos - atMatch[0].length)
      setSelectedIndex(0)
    } else {
      setMentionOpen(false)
      setMentionStartPos(-1)
    }
  }

  const selectMention = (option: MentionOption) => {
    if (mentionStartPos >= 0) {
      const beforeMention = value.slice(0, mentionStartPos)
      const cursorPos = inputRef.current?.selectionStart || value.length
      const afterMention = value.slice(cursorPos)
      const mentionText = `@${option.name} `
      const newValue = beforeMention + mentionText + afterMention

      setValue(newValue)
      setMentionOpen(false)
      setMentionStartPos(-1)

      // Set cursor position after mention
      setTimeout(() => {
        const newCursorPos = beforeMention.length + mentionText.length
        inputRef.current?.setSelectionRange(newCursorPos, newCursorPos)
        inputRef.current?.focus()
      }, 0)
    }
  }

  const getMethodColor = (method: string) => {
    const colors: Record<string, string> = {
      GET: 'blue',
      POST: 'green',
      PUT: 'orange',
      PATCH: 'cyan',
      DELETE: 'red',
    }
    return colors[method] || 'default'
  }

  const mentionContent = (
    <div style={{ width: 300, maxHeight: 300, overflow: 'auto' }}>
      {mentionOptions.length === 0 ? (
        <div style={{ padding: 12, textAlign: 'center' }}>
          <Text type="secondary">{t('api.noMatchingApis')}</Text>
        </div>
      ) : (
        <List
          size="small"
          dataSource={mentionOptions}
          renderItem={(item, index) => (
            <List.Item
              onClick={() => selectMention(item)}
              style={{
                cursor: 'pointer',
                padding: '8px 12px',
                background: index === selectedIndex ? '#e6f7ff' : 'transparent',
              }}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              <div style={{ width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Tag color={getMethodColor(item.method)} style={{ margin: 0 }}>
                    {item.method}
                  </Tag>
                  <Text strong style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.name}
                  </Text>
                </div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {item.description.slice(0, 50)}
                  {item.description.length > 50 ? '...' : ''}
                </Text>
              </div>
            </List.Item>
          )}
        />
      )}
    </div>
  )

  return (
    <div style={{ padding: '12px 16px', background: '#fff', borderTop: '1px solid #f0f0f0' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
        <Popover
          content={mentionContent}
          open={mentionOpen && !disabled && !loading}
          placement="topLeft"
          trigger={[]}
          overlayStyle={{ padding: 0 }}
          arrow={false}
        >
          <TextArea
            ref={inputRef as never}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={t('agent.inputPlaceholder')}
            disabled={disabled || loading}
            autoSize={{ minRows: 1, maxRows: 4 }}
            style={{ resize: 'none', borderRadius: 8, flex: 1 }}
          />
        </Popover>
        <Button
          type="primary"
          icon={loading ? <LoadingOutlined /> : <SendOutlined />}
          onClick={handleSend}
          disabled={!value.trim() || disabled || loading}
          style={{ height: 32 }}
        />
      </div>
    </div>
  )
}
