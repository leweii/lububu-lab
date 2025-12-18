## MODIFIED Requirements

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

#### Scenario: 页面级侧边栏折叠
- **WHEN** 用户点击页面侧边栏的折叠按钮
- **THEN** 页面侧边栏隐藏
- **AND** 显示展开按钮以恢复侧边栏
- **AND** 主内容区扩展占满空间

#### Scenario: 页面级侧边栏宽度调整
- **WHEN** 用户拖动页面侧边栏边缘的调整手柄
- **THEN** 侧边栏宽度随鼠标移动实时调整
- **AND** 宽度限制在最小200px和最大500px之间
- **AND** 调整后的宽度被记住

#### Scenario: 页面级侧边栏独立滚动
- **WHEN** 用户在页面侧边栏内滚动
- **THEN** 仅侧边栏内容滚动
- **AND** 主内容区保持不动
