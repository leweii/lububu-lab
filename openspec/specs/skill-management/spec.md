# Skill Management

## Purpose
管理API技能定义的核心能力，包括导入、编辑、组织和验证Skill。
## Requirements
### Requirement: Skill Definition Structure
系统 SHALL 支持完整的Skill定义结构，包含以下字段：
- `id`: 唯一标识符
- `name`: 技能名称
- `description`: 业务描述（供LLM理解）
- `category`: 分类/分组
- `api.method`: HTTP方法
- `api.endpoint`: API路径（支持路径参数）
- `api.headers`: 请求头定义
- `parameters`: 参数列表（名称、类型、必填、描述）
- `response.success_codes`: 成功状态码列表
- `response.key_fields`: 关键响应字段

#### Scenario: 创建完整Skill定义
- **WHEN** 用户提供所有必填字段
- **THEN** 系统创建Skill并生成唯一ID
- **AND** Skill可在列表中查看

#### Scenario: 缺少必填字段
- **WHEN** 用户未提供name或api.endpoint
- **THEN** 系统显示验证错误
- **AND** 不创建Skill

### Requirement: Skill Import Multi-Format Support

系统 SHALL 在导入预览阶段提供搜索过滤功能，允许用户快速定位目标API。

#### Scenario: 导入预览搜索过滤
- **WHEN** 系统显示将要创建的Skill列表预览
- **AND** 用户在搜索框中输入关键词
- **THEN** 列表实时过滤显示匹配的Skill
- **AND** 匹配范围包括name、endpoint和method
- **AND** 搜索不区分大小写
- **AND** 清空搜索框恢复显示全部Skill

### Requirement: Skill Business Description
系统 SHALL 要求每个Skill包含业务描述，用于LLM理解技能用途。

#### Scenario: 编辑业务描述
- **WHEN** 用户编辑Skill的description字段
- **THEN** 系统保存更新
- **AND** 在Skill列表中显示描述摘要

#### Scenario: 描述为空警告
- **WHEN** Skill的description为空
- **THEN** 系统在Skill卡片上显示警告标识
- **AND** 提示"缺少业务描述，LLM可能无法正确匹配"

### Requirement: Skill Category Organization
系统 SHALL 支持按分类组织Skills，便于管理和查找。

#### Scenario: 创建分类
- **WHEN** 用户创建新分类
- **THEN** 分类出现在侧边栏
- **AND** 可将Skills拖拽到该分类

#### Scenario: 按分类筛选
- **WHEN** 用户选择某个分类
- **THEN** 仅显示该分类下的Skills

### Requirement: Skill Validation
系统 SHALL 验证Skill定义的完整性和正确性。

#### Scenario: 验证端点格式
- **WHEN** 用户输入endpoint
- **THEN** 系统验证格式（如 /api/v1/recipes/{id}）
- **AND** 提取路径参数添加到parameters

#### Scenario: 测试Skill连通性
- **WHEN** 用户点击"测试连接"
- **THEN** 系统使用当前环境配置发送测试请求
- **AND** 显示响应状态和耗时

### Requirement: Skill Repository Layer
系统 SHALL 提供数据访问层封装所有Skill的数据库操作。

#### Scenario: 创建Skill
- **WHEN** 调用repository.create(skill)
- **THEN** 生成唯一ID并存入数据库
- **AND** 返回完整的Skill对象

#### Scenario: 批量创建Skills
- **WHEN** 调用repository.createMany(skills)
- **THEN** 在单个事务中创建所有Skills
- **AND** 返回创建的Skill数量

#### Scenario: 查询Skills列表
- **WHEN** 调用repository.list(filter)
- **THEN** 返回符合条件的Skills
- **AND** 支持按category筛选

### Requirement: Multi-Format Parser Service
系统 SHALL 提供多格式API定义文件解析服务，支持OpenAPI 3.0.x、Swagger 2.0、Postman Collection和cURL命令。

#### Scenario: 自动格式检测
- **WHEN** 传入文件内容
- **THEN** 自动检测格式类型（OpenAPI 3.0/Swagger 2.0/Postman/cURL）
- **AND** 返回检测结果和对应解析器

#### Scenario: 解析OpenAPI 3.0.x
- **WHEN** 检测到openapi字段为3.0.x
- **THEN** 解析paths和components/schemas
- **AND** 返回Skill骨架列表

#### Scenario: 解析Swagger 2.0
- **WHEN** 检测到swagger字段为2.0
- **THEN** 解析paths和definitions
- **AND** 返回Skill骨架列表

#### Scenario: 解析Postman Collection
- **WHEN** 检测到Postman Collection v2.x格式
- **THEN** 递归解析item数组
- **AND** 提取request中的URL、method、headers、body
- **AND** 返回Skill骨架列表

#### Scenario: 解析cURL命令
- **WHEN** 传入以"curl "开头的文本
- **THEN** 解析URL、-X、-H、-d等参数
- **AND** 支持多行命令（\换行）
- **AND** 返回Skill骨架

### Requirement: Skill IPC Handlers
系统 SHALL 通过IPC暴露Skill操作给渲染进程。

#### Scenario: 注册Skill处理器
- **WHEN** 主进程启动
- **THEN** 注册skill:list, skill:create, skill:update, skill:delete处理器
- **AND** 注册skill:import处理器用于多格式导入

#### Scenario: 文件选择对话框
- **WHEN** 渲染进程请求导入
- **THEN** 主进程打开文件选择对话框
- **AND** 支持.json、.yaml、.yml文件类型

#### Scenario: cURL输入处理
- **WHEN** 渲染进程发送cURL文本
- **THEN** 主进程调用cURL解析器
- **AND** 返回解析后的Skill骨架

