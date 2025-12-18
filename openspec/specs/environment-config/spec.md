# Environment Configuration

环境配置管理能力，支持多环境切换和认证管理。

## Requirements

### Requirement: Environment Definition
系统 SHALL 支持定义多个目标环境配置。

#### Scenario: 创建环境
- **WHEN** 用户创建新环境
- **THEN** 系统保存环境配置，包含：
  - `name`: 环境名称（如dev, staging, prod）
  - `baseUrl`: API基础URL
  - `timeout`: 请求超时时间
  - `headers`: 默认请求头

#### Scenario: 切换环境
- **WHEN** 用户从下拉菜单切换环境
- **THEN** 后续所有API调用使用新环境配置
- **AND** 界面显示当前环境标识

#### Scenario: 删除环境
- **WHEN** 用户删除环境
- **THEN** 系统确认后删除
- **AND** 如果是当前环境，切换到默认环境

### Requirement: Authentication Configuration
系统 SHALL 支持多种认证方式配置。

#### Scenario: API Key认证
- **WHEN** 用户配置API Key认证
- **THEN** 系统自动在请求头中添加API Key
- **AND** Key值加密存储

#### Scenario: JWT Token认证
- **WHEN** 用户配置JWT认证
- **THEN** 系统在Authorization头添加Bearer Token
- **AND** 支持Token刷新配置

#### Scenario: Cookie认证
- **WHEN** 用户配置Cookie认证
- **THEN** 系统维护Cookie会话
- **AND** 支持登录Skill自动获取Cookie

#### Scenario: OAuth 2.0认证
- **WHEN** 用户配置OAuth 2.0
- **THEN** 系统支持授权码流程
- **AND** 自动处理Token刷新

### Requirement: Variable Management
系统 SHALL 支持环境变量，可在Skill参数和断言中引用。

#### Scenario: 定义环境变量
- **WHEN** 用户在环境中定义变量
- **THEN** 变量可通过`{{env.变量名}}`引用

#### Scenario: 敏感变量
- **WHEN** 用户标记变量为敏感
- **THEN** 变量值在界面上隐藏显示
- **AND** 不出现在日志和报告中

### Requirement: Proxy Configuration
系统 SHALL 支持HTTP代理配置，适应企业网络环境。

#### Scenario: 配置代理
- **WHEN** 用户配置HTTP代理
- **THEN** 所有API请求通过代理发送

#### Scenario: 代理认证
- **WHEN** 代理需要认证
- **THEN** 系统支持用户名/密码认证

#### Scenario: 代理绕过
- **WHEN** 用户配置代理绕过列表
- **THEN** 匹配的地址直连不走代理

### Requirement: SSL Configuration
系统 SHALL 支持SSL/TLS配置。

#### Scenario: 忽略SSL错误
- **WHEN** 用户启用"忽略SSL错误"
- **THEN** 系统跳过证书验证
- **AND** 显示安全警告

#### Scenario: 自定义CA证书
- **WHEN** 用户上传CA证书
- **THEN** 系统使用该证书验证服务器
