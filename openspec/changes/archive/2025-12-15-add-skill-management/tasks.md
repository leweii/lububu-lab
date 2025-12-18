# Tasks: Skill管理功能实现

## 1. 数据层
- [x] 1.1 创建SkillRepository类封装数据库操作
- [x] 1.2 实现Skill的CRUD方法（create, read, update, delete）
- [x] 1.3 实现分类查询和统计方法
- [x] 1.4 添加IPC处理器暴露Skill操作给渲染进程

## 2. API定义解析服务（多格式支持）
- [x] 2.1 安装解析依赖（js-yaml用于YAML解析）
- [x] 2.2 实现格式自动检测逻辑
- [x] 2.3 实现OpenAPI 3.0.x解析器（paths + components/schemas）
- [x] 2.4 实现Swagger 2.0解析器（paths + definitions）
- [x] 2.5 实现Postman Collection v2.x解析器（item数组）
- [x] 2.6 实现cURL命令解析器（URL/method/headers/data）
- [x] 2.7 实现统一的Skill骨架生成逻辑
- [x] 2.8 添加文件选择和导入IPC处理器

## 3. 状态管理
- [x] 3.1 创建useSkillStore（Zustand）
- [x] 3.2 实现skills列表状态管理
- [x] 3.3 实现分类筛选状态
- [x] 3.4 实现当前编辑Skill状态
- [x] 3.5 封装异步操作（加载、保存、删除）

## 4. UI组件开发
- [x] 4.1 创建SkillCard组件（列表项展示）
- [x] 4.2 创建SkillList组件（列表+筛选）
- [x] 4.3 创建SkillEditor组件（详情编辑）→ 改为SkillDetailPanel
- [x] 4.4 创建ImportModal组件（导入预览）
- [x] 4.5 创建CategorySidebar组件（分类导航）
- [x] 4.6 创建SkillTestPanel组件（连通性测试）

## 5. 页面集成
- [x] 5.1 重写SkillsPage页面布局
- [x] 5.2 集成文件上传功能
- [x] 5.3 集成列表和编辑器交互
- [x] 5.4 实现新建/编辑/删除流程
- [x] 5.5 实现分类管理交互

## 6. 连通性测试
- [x] 6.1 实现HTTP请求发送服务（主进程）
- [x] 6.2 实现测试参数表单
- [x] 6.3 实现响应结果展示
- [x] 6.4 实现请求耗时统计

## 7. 验证
- [x] 7.1 测试OpenAPI 3.0.x文件导入（JSON/YAML）
- [x] 7.2 测试Swagger 2.0文件导入
- [x] 7.3 测试Postman Collection导入
- [x] 7.4 测试cURL命令解析
- [x] 7.5 测试Skill编辑保存
- [x] 7.6 测试分类筛选功能
- [x] 7.7 测试连通性测试功能
- [x] 7.8 验证数据持久化

## 构建验证
- [x] `npm run build` 成功
- [x] 数据库初始化成功
