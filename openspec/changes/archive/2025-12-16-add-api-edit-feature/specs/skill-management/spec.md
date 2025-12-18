# Skill Management - API Edit Feature Delta

## ADDED Requirements

### Requirement: API Editor Modal
系统 SHALL 提供 API 编辑弹窗，允许用户修改已导入的 API 定义。

#### Scenario: 打开编辑弹窗
- **GIVEN** 用户在 API 库或详情页面
- **WHEN** 用户点击编辑按钮
- **THEN** 系统打开编辑弹窗
- **AND** 表单预填当前 API 数据

#### Scenario: 编辑基本信息
- **GIVEN** 编辑弹窗已打开
- **WHEN** 用户修改 name, description, category 字段
- **AND** 点击保存
- **THEN** 系统更新 API 定义
- **AND** 关闭弹窗
- **AND** 刷新 API 列表

#### Scenario: 编辑参数列表
- **GIVEN** 编辑弹窗已打开
- **WHEN** 用户添加、编辑或删除参数
- **AND** 点击保存
- **THEN** 系统更新 API 参数定义

#### Scenario: 表单验证失败
- **GIVEN** 编辑弹窗已打开
- **WHEN** 用户清空必填字段（如 name, endpoint）
- **AND** 点击保存
- **THEN** 系统显示验证错误
- **AND** 不关闭弹窗

#### Scenario: 取消编辑
- **GIVEN** 编辑弹窗已打开
- **WHEN** 用户点击取消
- **THEN** 系统关闭弹窗
- **AND** 不保存任何更改
