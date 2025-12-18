import { describe, it, expect } from 'vitest'
import { parseIntent, extractContextReferences } from './intent-parser'

describe('intent-parser', () => {
  describe('parseIntent', () => {
    describe('execute_test intent', () => {
      it('should recognize "执行" pattern with simple text', () => {
        const result = parseIntent('执行菜谱测试')
        expect(result.intent.type).toBe('execute_test')
        expect(result.confidence).toBeGreaterThan(0.5)
      })

      it('should recognize "运行测试" pattern', () => {
        const result = parseIntent('运行测试登录验证')
        expect(result.intent.type).toBe('execute_test')
      })

      it('should recognize "跑一下测试" pattern', () => {
        const result = parseIntent('跑一下测试API')
        expect(result.intent.type).toBe('execute_test')
      })
    })

    describe('show_context intent', () => {
      it('should recognize "显示上下文" pattern', () => {
        const result = parseIntent('显示当前上下文')
        expect(result.intent.type).toBe('show_context')
        expect(result.confidence).toBeGreaterThan(0.8)
      })

      it('should recognize "查看变量" pattern', () => {
        const result = parseIntent('查看当前变量')
        expect(result.intent.type).toBe('show_context')
      })

      it('should recognize "当前有哪些变量" pattern', () => {
        const result = parseIntent('当前有哪些变量')
        expect(result.intent.type).toBe('show_context')
      })
    })

    describe('save_as_test_case intent', () => {
      it('should recognize "保存为测试用例" pattern', () => {
        const result = parseIntent('保存为测试用例')
        expect(result.intent.type).toBe('save_as_test_case')
        expect(result.confidence).toBeGreaterThan(0.5)
      })

      it('should recognize "把操作保存为测试" pattern', () => {
        const result = parseIntent('把刚才的操作保存为测试')
        expect(result.intent.type).toBe('save_as_test_case')
      })

      it('should recognize "创建测试用例" pattern', () => {
        const result = parseIntent('创建测试用例')
        expect(result.intent.type).toBe('save_as_test_case')
      })
    })

    describe('call_api intent - create', () => {
      it('should recognize "创建" pattern and extract name', () => {
        const result = parseIntent('创建一个名叫红烧肉的菜谱')
        expect(result.intent.type).toBe('call_api')
        expect(result.intent).toHaveProperty('parameters')
        const params = (result.intent as { parameters: Record<string, unknown> }).parameters
        // The name extractor matches to the first bracket or delimiter
        expect(params.name).toBe('红烧肉的菜谱')
      })

      it('should extract price parameter', () => {
        const result = parseIntent('创建一个名叫红烧肉的菜谱，价格45元')
        expect(result.intent.type).toBe('call_api')
        const params = (result.intent as { parameters: Record<string, unknown> }).parameters
        expect(params.price).toBe(45)
      })

      it('should recognize "新建" pattern', () => {
        const result = parseIntent('新建一个用户')
        expect(result.intent.type).toBe('call_api')
      })

      it('should recognize "添加" pattern', () => {
        const result = parseIntent('添加一个订单')
        expect(result.intent.type).toBe('call_api')
      })
    })

    describe('call_api intent - query', () => {
      it('should recognize "查询" pattern', () => {
        const result = parseIntent('查询ID为123的菜谱')
        expect(result.intent.type).toBe('call_api')
        const params = (result.intent as { parameters: Record<string, unknown> }).parameters
        expect(params.id).toBe('123')
      })

      it('should recognize "获取" pattern', () => {
        const result = parseIntent('获取一下用户信息')
        expect(result.intent.type).toBe('call_api')
      })

      it('should recognize "查看" pattern', () => {
        const result = parseIntent('查看订单详情')
        expect(result.intent.type).toBe('call_api')
      })

      it('should extract ID from pattern like "123的"', () => {
        const result = parseIntent('查询456的订单')
        expect(result.intent.type).toBe('call_api')
        const params = (result.intent as { parameters: Record<string, unknown> }).parameters
        expect(params.id).toBe('456')
      })
    })

    describe('call_api intent - delete', () => {
      it('should recognize "删除" pattern and extract ID', () => {
        const result = parseIntent('删除ID为789的菜谱')
        expect(result.intent.type).toBe('call_api')
        const params = (result.intent as { parameters: Record<string, unknown> }).parameters
        expect(params.id).toBe('789')
      })

      it('should recognize "移除" pattern', () => {
        const result = parseIntent('移除用户123')
        expect(result.intent.type).toBe('call_api')
        const params = (result.intent as { parameters: Record<string, unknown> }).parameters
        expect(params.id).toBe('123')
      })
    })

    describe('call_api intent - update', () => {
      it('should recognize "更新" pattern', () => {
        const result = parseIntent('更新ID为123的菜谱')
        expect(result.intent.type).toBe('call_api')
        const params = (result.intent as { parameters: Record<string, unknown> }).parameters
        expect(params.id).toBe('123')
      })

      it('should recognize "修改" pattern', () => {
        const result = parseIntent('修改用户信息')
        expect(result.intent.type).toBe('call_api')
      })
    })

    describe('fallback behavior', () => {
      it('should return call_api with low confidence for unrecognized input', () => {
        const result = parseIntent('调用菜谱接口')
        expect(result.intent.type).toBe('call_api')
        expect(result.confidence).toBeLessThanOrEqual(0.5)
      })

      it('should return unknown for empty input', () => {
        const result = parseIntent('')
        expect(result.intent.type).toBe('unknown')
        expect(result.confidence).toBe(0)
      })

      it('should return unknown for whitespace-only input', () => {
        const result = parseIntent('   ')
        expect(result.intent.type).toBe('unknown')
        expect(result.confidence).toBe(0)
      })
    })
  })

  describe('extractContextReferences', () => {
    it('should extract last response reference', () => {
      const result = extractContextReferences('用上一步返回的id')
      expect(result.useLastResponse).toBe('id')
    })

    it('should extract variable references', () => {
      const result = extractContextReferences('使用{{userId}}和{{orderId}}')
      expect(result.variables).toEqual(['userId', 'orderId'])
    })

    it('should handle both types of references', () => {
      const result = extractContextReferences('用上一步返回的token和{{baseUrl}}')
      expect(result.useLastResponse).toBe('token和{{baseUrl}}')
      expect(result.variables).toEqual(['baseUrl'])
    })

    it('should return empty object for input without references', () => {
      const result = extractContextReferences('创建一个菜谱')
      expect(result.useLastResponse).toBeUndefined()
      expect(result.variables).toBeUndefined()
    })
  })
})
