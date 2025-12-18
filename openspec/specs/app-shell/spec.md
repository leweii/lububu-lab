# app-shell Specification

## Purpose
TBD - created by archiving change add-project-scaffold. Update Purpose after archive.
## Requirements
### Requirement: Application Window Management
系统 SHALL 提供标准的桌面窗口管理功能。

#### Scenario: 启动应用
- **WHEN** 用户启动应用
- **THEN** 显示主窗口
- **AND** 窗口尺寸恢复到上次关闭时的大小和位置

#### Scenario: 窗口控制
- **WHEN** 用户点击窗口控制按钮
- **THEN** 支持最小化、最大化、关闭操作
- **AND** macOS支持红绿灯按钮

### Requirement: Main Layout Structure
系统 SHALL 提供侧边栏 + 内容区的主布局结构。

#### Scenario: 侧边栏导航
- **WHEN** 应用加载完成
- **THEN** 侧边栏显示导航菜单：Skills、测试用例、执行记录、设置
- **AND** 当前页面对应的菜单项高亮

#### Scenario: 页面切换
- **WHEN** 用户点击侧边栏菜单项
- **THEN** 内容区切换到对应页面
- **AND** URL路由同步更新

#### Scenario: 侧边栏折叠
- **WHEN** 用户点击折叠按钮
- **THEN** 侧边栏收起为图标模式
- **AND** 内容区扩展占满空间

### Requirement: Local Data Persistence
系统 SHALL 使用SQLite提供本地数据持久化能力。

#### Scenario: 数据库初始化
- **WHEN** 应用首次启动
- **THEN** 自动创建数据库文件
- **AND** 执行表结构初始化

#### Scenario: 数据库迁移
- **WHEN** 应用版本升级导致表结构变化
- **THEN** 自动执行迁移脚本
- **AND** 保留已有数据

#### Scenario: 数据读写
- **WHEN** 渲染进程需要访问数据库
- **THEN** 通过IPC调用主进程数据库服务
- **AND** 返回查询结果或执行状态

### Requirement: IPC Communication
系统 SHALL 提供安全的主进程与渲染进程通信机制。

#### Scenario: API暴露
- **WHEN** 渲染进程加载
- **THEN** 通过contextBridge暴露受限API
- **AND** 不直接暴露Node.js或ipcRenderer

#### Scenario: 类型安全
- **WHEN** 开发者调用IPC API
- **THEN** TypeScript提供完整的类型提示
- **AND** 参数和返回值类型受检查

### Requirement: Application Settings
系统 SHALL 提供应用设置的持久化存储。

#### Scenario: 保存设置
- **WHEN** 用户修改设置
- **THEN** 设置自动保存到数据库
- **AND** 下次启动时恢复

#### Scenario: 默认设置
- **WHEN** 设置项无已保存值
- **THEN** 使用预定义的默认值

