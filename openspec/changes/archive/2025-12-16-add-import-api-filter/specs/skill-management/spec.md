# Skill Management (Delta)

## MODIFIED Requirements

### Requirement: Skill Import Multi-Format Support

系统 SHALL 在导入预览阶段提供搜索过滤功能，允许用户快速定位目标API。

#### Scenario: 导入预览搜索过滤
- **WHEN** 系统显示将要创建的Skill列表预览
- **AND** 用户在搜索框中输入关键词
- **THEN** 列表实时过滤显示匹配的Skill
- **AND** 匹配范围包括name、endpoint和method
- **AND** 搜索不区分大小写
- **AND** 清空搜索框恢复显示全部Skill
