import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider } from 'antd'
import App from './App'
import './styles/index.css'
// Initialize i18n
import './i18n'

console.log('[Renderer] main.tsx loaded')
console.log('[Renderer] Root element:', document.getElementById('root'))

try {
  console.log('[Renderer] Creating React root...')
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: '#1890ff',
            borderRadius: 6,
          },
        }}
      >
        <App />
      </ConfigProvider>
    </React.StrictMode>
  )
  console.log('[Renderer] React render called')
} catch (error) {
  console.error('[Renderer] Error initializing React:', error)
}
