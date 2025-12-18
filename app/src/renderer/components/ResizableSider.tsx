/**
 * Collapsible Sider Component
 *
 * A wrapper around Ant Design's Sider that adds:
 * - Collapse/expand toggle
 * - Persisted collapsed state
 */

import React, { useState, useEffect } from 'react'
import { Layout, Button } from 'antd'
import { LeftOutlined, RightOutlined } from '@ant-design/icons'

const { Sider } = Layout

interface ResizableSiderProps {
  children: React.ReactNode
  defaultWidth?: number
  storageKey?: string
}

const DEFAULT_WIDTH = 320
const COLLAPSED_WIDTH = 40

export default function ResizableSider({
  children,
  defaultWidth = DEFAULT_WIDTH,
  storageKey,
}: ResizableSiderProps) {
  // Load saved state from localStorage
  const getSavedState = () => {
    if (!storageKey) return { collapsed: false }
    try {
      const saved = localStorage.getItem(`sider-${storageKey}`)
      if (saved) {
        const parsed = JSON.parse(saved)
        return {
          collapsed: parsed.collapsed ?? false,
        }
      }
    } catch {
      // Ignore parse errors
    }
    return { collapsed: false }
  }

  const savedState = getSavedState()
  const [collapsed, setCollapsed] = useState(savedState.collapsed)

  // Save state to localStorage
  useEffect(() => {
    if (storageKey) {
      localStorage.setItem(`sider-${storageKey}`, JSON.stringify({ collapsed }))
    }
  }, [collapsed, storageKey])

  const toggleCollapsed = () => {
    setCollapsed(!collapsed)
  }

  return (
    <Sider
      width={collapsed ? COLLAPSED_WIDTH : defaultWidth}
      trigger={null}
      style={{
        background: '#fff',
        borderRight: '1px solid #f0f0f0',
        position: 'relative',
        transition: 'width 0.2s',
        minHeight: 0,
        flex: '0 0 auto',
      }}
    >
      {/* Content - hidden when collapsed */}
      {!collapsed && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          flexDirection: 'column',
        }}>
          {children}
        </div>
      )}

      {/* Collapse/Expand toggle - at bottom */}
      <Button
        type="text"
        size="small"
        icon={collapsed ? <RightOutlined /> : <LeftOutlined />}
        onClick={toggleCollapsed}
        style={{
          position: 'absolute',
          bottom: 12,
          right: collapsed ? 6 : 8,
          width: 28,
          height: 28,
          borderRadius: '50%',
          background: '#fff',
          border: '1px solid #e0e0e0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      />
    </Sider>
  )
}
