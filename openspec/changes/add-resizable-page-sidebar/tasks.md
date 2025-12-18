## 1. Create ResizableSider Component
- [x] 1.1 Create `ResizableSider.tsx` component with drag handle
- [x] 1.2 Add collapse/expand toggle button
- [x] 1.3 Support min/max width constraints
- [x] 1.4 Add smooth transition animations

## 2. Update State Management
- [x] 2.1 Add page sidebar state to `useAppStore` (width, collapsed per page key)
- [x] 2.2 Persist sidebar preferences to localStorage or settings

## 3. Update Pages
- [x] 3.1 Refactor ApisPage to use ResizableSider for Categories
- [x] 3.2 Refactor TestCasesPage to use ResizableSider for Test Cases list
- [x] 3.3 Refactor ExecutionsPage to use ResizableSider for Execution History

## 4. Testing & Polish
- [x] 4.1 Verify independent scrolling works with resizable sidebar
- [x] 4.2 Test collapse/expand behavior
- [x] 4.3 Test drag resize functionality
- [x] 4.4 Ensure state persists across page navigation and app restart
