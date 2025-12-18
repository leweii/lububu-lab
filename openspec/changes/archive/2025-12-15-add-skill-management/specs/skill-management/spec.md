# Skill Management - Implementation Delta

本变更实现 `specs/skill-management/spec.md` 中定义的核心需求。

## ADDED Requirements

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
