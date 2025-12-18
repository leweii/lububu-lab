import { useState, useRef, useEffect } from 'react'
import { Input, Button, Space } from 'antd'
import { SendOutlined, LoadingOutlined } from '@ant-design/icons'

const { TextArea } = Input

interface ChatInputProps {
  onSend: (message: string) => void
  disabled?: boolean
  loading?: boolean
  placeholder?: string
  initialValue?: string
}

export default function ChatInput({
  onSend,
  disabled = false,
  loading = false,
  placeholder = '输入消息... 例如: "创建一个名为红烧肉的菜谱"',
  initialValue = '',
}: ChatInputProps) {
  const [value, setValue] = useState(initialValue)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // 当initialValue变化时更新value
  useEffect(() => {
    if (initialValue) {
      setValue(initialValue)
    }
  }, [initialValue])

  useEffect(() => {
    if (!disabled && !loading) {
      inputRef.current?.focus()
    }
  }, [disabled, loading])

  const handleSend = () => {
    const trimmed = value.trim()
    if (trimmed && !disabled && !loading) {
      onSend(trimmed)
      setValue('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div
      style={{
        padding: '12px 16px',
        borderTop: '1px solid #f0f0f0',
        background: '#fff',
      }}
    >
      <Space.Compact style={{ width: '100%' }}>
        <TextArea
          ref={inputRef as never}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled || loading}
          autoSize={{ minRows: 1, maxRows: 4 }}
          style={{ resize: 'none' }}
        />
        <Button
          type="primary"
          icon={loading ? <LoadingOutlined /> : <SendOutlined />}
          onClick={handleSend}
          disabled={!value.trim() || disabled || loading}
          style={{ height: 'auto' }}
        >
          发送
        </Button>
      </Space.Compact>
      <div style={{ marginTop: 4 }}>
        <span style={{ fontSize: 11, color: '#999' }}>
          按 Enter 发送, Shift+Enter 换行
        </span>
      </div>
    </div>
  )
}
