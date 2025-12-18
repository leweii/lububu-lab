/**
 * Test Case Execution Engine
 *
 * Handles the execution of test cases, including:
 * - Sequential and parallel execution
 * - Assertion validation
 * - Variable extraction
 * - Result recording
 */

import { sendRequest, type HttpResponse } from '../http-client'
import { apiRepository } from '../../repositories/api-repository'
import { executionRepository } from '../../repositories/execution-repository'
import type {
  TestCaseDefinition,
  ExecutionResult,
  StepResult,
  Assertion,
  AssertionResult,
  ExecutionOptions,
  BatchExecutionOptions,
  ApiCallResult,
} from '../../../shared/types'

// JSONPath-like value extraction
function getValueByPath(obj: unknown, path: string): unknown {
  if (!path || path === '$') return obj

  // Handle status code special case
  if (path === 'status' || path === '$.status') {
    return undefined // Will be handled separately
  }

  // Remove leading $. if present
  const cleanPath = path.startsWith('$.') ? path.slice(2) : path.startsWith('$') ? path.slice(1) : path

  const parts = cleanPath.split(/[.\[\]]/).filter(Boolean)
  let current: unknown = obj

  for (const part of parts) {
    if (current === null || current === undefined) return undefined
    if (typeof current === 'object') {
      current = (current as Record<string, unknown>)[part]
    } else {
      return undefined
    }
  }

  return current
}

// Validate a single assertion
function validateAssertion(
  assertion: Assertion,
  response: HttpResponse,
  responseBody: unknown
): AssertionResult {
  // Create a deep copy of the assertion to ensure immutability
  // This prevents any modifications to the original assertion from affecting the result
  const assertionCopy: Assertion = {
    type: assertion.type,
    field: assertion.field,
    // Deep copy expected value, handling undefined case
    expected: assertion.expected !== undefined
      ? JSON.parse(JSON.stringify(assertion.expected))
      : undefined,
  }

  try {
    let actual: unknown

    // Handle status code assertion
    if (assertion.type === 'status_code' || assertion.field === 'status') {
      actual = response.status
    } else {
      actual = getValueByPath(responseBody, assertion.field)
    }

    let passed = false

    switch (assertion.type) {
      case 'status_code':
        passed = actual === assertion.expected
        break

      case 'equals':
        passed = JSON.stringify(actual) === JSON.stringify(assertion.expected)
        break

      case 'contains':
        if (typeof actual === 'string' && typeof assertion.expected === 'string') {
          passed = actual.includes(assertion.expected)
        } else if (Array.isArray(actual)) {
          passed = actual.some((item) => JSON.stringify(item) === JSON.stringify(assertion.expected))
        } else {
          passed = false
        }
        break

      case 'exists':
        passed = actual !== undefined && actual !== null
        break

      case 'matches':
        if (typeof actual === 'string' && typeof assertion.expected === 'string') {
          const regex = new RegExp(assertion.expected)
          passed = regex.test(actual)
        } else {
          passed = false
        }
        break

      default:
        passed = false
    }

    return {
      assertion: assertionCopy,
      passed,
      actual,
    }
  } catch (error) {
    return {
      assertion: assertionCopy,
      passed: false,
      error: error instanceof Error ? error.message : 'Assertion validation error',
    }
  }
}

// Extract variables from response
function extractVariables(
  responseBody: unknown,
  extractions: Record<string, string>
): Record<string, unknown> {
  const variables: Record<string, unknown> = {}

  for (const [name, path] of Object.entries(extractions)) {
    variables[name] = getValueByPath(responseBody, path)
  }

  return variables
}

// Check if an object is actually an array stored as object with numeric keys
function isArrayLikeObject(obj: Record<string, unknown>): boolean {
  const keys = Object.keys(obj)
  if (keys.length === 0) return false

  // Check if all keys are consecutive numeric strings starting from 0
  return keys.every((key, index) => key === String(index))
}

// Convert object with numeric keys back to array
function objectToArray(obj: Record<string, unknown>): unknown[] {
  const keys = Object.keys(obj).sort((a, b) => Number(a) - Number(b))
  return keys.map(key => obj[key])
}

// Replace variables in parameters (handles both objects and arrays)
function interpolateValue(
  value: unknown,
  variables: Record<string, unknown>
): unknown {
  if (typeof value === 'string') {
    // Replace {{variableName}} with actual values
    return value.replace(/\{\{(\w+)\}\}/g, (_, varName) => {
      const varValue = variables[varName]
      return varValue !== undefined ? String(varValue) : `{{${varName}}}`
    })
  } else if (Array.isArray(value)) {
    // Handle arrays - preserve array structure
    return value.map(item => interpolateValue(item, variables))
  } else if (typeof value === 'object' && value !== null) {
    const obj = value as Record<string, unknown>

    // Check if this object is actually an array stored with numeric keys
    if (isArrayLikeObject(obj)) {
      const arr = objectToArray(obj)
      return arr.map(item => interpolateValue(item, variables))
    }

    // Handle regular objects
    const result: Record<string, unknown> = {}
    for (const [key, val] of Object.entries(obj)) {
      result[key] = interpolateValue(val, variables)
    }
    return result
  } else {
    return value
  }
}

function interpolateParameters(
  parameters: Record<string, unknown>,
  variables: Record<string, unknown>
): Record<string, unknown> {
  const result: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(parameters)) {
    result[key] = interpolateValue(value, variables)
  }

  return result
}

export class ExecutionEngine {
  /**
   * Execute a single test case
   */
  async execute(
    testCase: TestCaseDefinition,
    options: ExecutionOptions
  ): Promise<ExecutionResult> {
    console.log('[ExecutionEngine] Starting execution for test case:', testCase.id, testCase.name)
    console.log('[ExecutionEngine] Options:', JSON.stringify(options, null, 2))

    const startTime = Date.now()

    // Create execution record
    console.log('[ExecutionEngine] Creating execution record...')
    let execution
    try {
      execution = executionRepository.create({
        testCaseId: testCase.id,
        testCaseName: testCase.name,
        environment: options.baseUrl,
      })
      console.log('[ExecutionEngine] Execution record created:', execution.id)
    } catch (error) {
      console.error('[ExecutionEngine] Failed to create execution record:', error)
      throw error
    }

    // Update status to running
    console.log('[ExecutionEngine] Updating status to running...')
    executionRepository.updateStatus(execution.id, 'running')

    const stepResults: StepResult[] = []
    const variables: Record<string, unknown> = {}
    let overallPassed = true

    console.log('[ExecutionEngine] Starting step execution. Total steps:', testCase.steps.length)

    for (let i = 0; i < testCase.steps.length; i++) {
      const step = testCase.steps[i]
      console.log(`[ExecutionEngine] Step ${i + 1}/${testCase.steps.length}:`, step.apiName || step.apiId)
      const stepStartTime = Date.now()

      try {
        // Interpolate parameters with variables
        const interpolatedParams = interpolateParameters(step.parameters, variables)
        console.log(`[ExecutionEngine] Step ${i + 1} - Interpolated params:`, JSON.stringify(interpolatedParams))

        // Get API definition
        console.log(`[ExecutionEngine] Step ${i + 1} - Looking up API:`, step.apiId)
        const api = apiRepository.getById(step.apiId)
        if (!api) {
          console.error(`[ExecutionEngine] Step ${i + 1} - API not found:`, step.apiId)
          const errorResult: StepResult = {
            stepIndex: i,
            status: 'failed',
            assertions: [],
            error: `API not found: ${step.apiId}`,
            duration: Date.now() - stepStartTime,
          }
          stepResults.push(errorResult)
          executionRepository.addStepResult(execution.id, errorResult)
          overallPassed = false

          if (options.stopOnFailure) break
          continue
        }
        console.log(`[ExecutionEngine] Step ${i + 1} - Found API:`, api.name, api.api.method, api.api.endpoint)

        // Build request URL
        let url = options.baseUrl.replace(/\/$/, '') + api.api.endpoint

        // Handle path parameters
        for (const param of api.parameters.filter((p) => p.in === 'path')) {
          const value = interpolatedParams[param.name]
          if (value !== undefined) {
            url = url.replace(`{${param.name}}`, String(value))
          }
        }

        // Handle query parameters
        const queryParams = api.parameters.filter((p) => p.in === 'query')
        if (queryParams.length > 0) {
          const searchParams = new URLSearchParams()
          for (const param of queryParams) {
            const value = interpolatedParams[param.name]
            if (value !== undefined) {
              searchParams.append(param.name, String(value))
            }
          }
          const queryString = searchParams.toString()
          if (queryString) {
            url += (url.includes('?') ? '&' : '?') + queryString
          }
        }

        // Build headers
        const headers: Record<string, string> = {
          ...options.headers,
          ...api.api.headers,
        }

        // Handle header parameters
        for (const param of api.parameters.filter((p) => p.in === 'header')) {
          const value = interpolatedParams[param.name]
          if (value !== undefined) {
            headers[param.name] = String(value)
          }
        }

        // Build body
        let body: string | undefined
        console.log(`[ExecutionEngine] Step ${i + 1} - API parameters:`, JSON.stringify(api.parameters))
        const bodyParams = api.parameters.filter((p) => p.in === 'body')
        console.log(`[ExecutionEngine] Step ${i + 1} - Body params (in=body):`, JSON.stringify(bodyParams))

        if (['POST', 'PUT', 'PATCH'].includes(api.api.method)) {
          if (bodyParams.length > 0) {
            // Check if there's a generic "body" or "request" parameter that IS the entire body
            const genericBodyParam = bodyParams.find(p =>
              ['body', 'request', 'data', 'payload'].includes(p.name.toLowerCase())
            )

            if (bodyParams.length === 1 && genericBodyParam) {
              // Single generic body parameter - use its value directly as the entire body
              const value = interpolatedParams[genericBodyParam.name]
              if (value !== undefined) {
                if (typeof value === 'object') {
                  body = JSON.stringify(value)
                } else if (typeof value === 'string') {
                  try {
                    JSON.parse(value)
                    body = value
                  } catch {
                    body = JSON.stringify(value)
                  }
                } else {
                  body = JSON.stringify(value)
                }
              }
            } else {
              // Named body parameters - construct an object with parameter names as keys
              const bodyObj: Record<string, unknown> = {}
              for (const param of bodyParams) {
                const value = interpolatedParams[param.name]
                if (value !== undefined) {
                  bodyObj[param.name] = value
                }
              }
              body = JSON.stringify(bodyObj)
            }
          } else if (Object.keys(interpolatedParams).length > 0) {
            // Fallback: No body parameters defined in API, but step has parameters
            // Use step parameters directly as body (common case for simple APIs)
            console.log(`[ExecutionEngine] Step ${i + 1} - Using step parameters directly as body (no API body params defined)`)
            body = JSON.stringify(interpolatedParams)
          }
        }

        // Send request
        console.log(`[ExecutionEngine] Step ${i + 1} - Sending request:`, api.api.method, url)
        console.log(`[ExecutionEngine] Step ${i + 1} - Headers:`, JSON.stringify(headers))
        console.log(`[ExecutionEngine] Step ${i + 1} - Body:`, body)

        let response
        try {
          response = await sendRequest({
            method: api.api.method,
            url,
            headers,
            body,
            timeout: options.timeout || 30000,
          })
          console.log(`[ExecutionEngine] Step ${i + 1} - Response status:`, response.status, response.statusText)
        } catch (reqError) {
          console.error(`[ExecutionEngine] Step ${i + 1} - Request failed:`, reqError)
          throw reqError
        }

        // Parse response body
        let responseBody: unknown
        try {
          responseBody = JSON.parse(response.body)
          console.log(`[ExecutionEngine] Step ${i + 1} - Response body parsed successfully`)
        } catch {
          responseBody = response.body
          console.log(`[ExecutionEngine] Step ${i + 1} - Response body is not JSON, using raw:`, typeof response.body)
        }

        // Build API call result
        const apiCall: ApiCallResult = {
          apiId: api.id,
          apiName: api.name,
          request: {
            method: api.api.method,
            url,
            headers,
            body: body ? JSON.parse(body) : undefined,
          },
          response: {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
            body: responseBody,
            duration: response.duration,
          },
          success: response.status >= 200 && response.status < 300,
        }

        // Validate assertions
        console.log(`[ExecutionEngine] Step ${i + 1} - Validating ${step.assertions.length} assertions`)
        const assertionResults = step.assertions.map((assertion) =>
          validateAssertion(assertion, response, responseBody)
        )

        const stepPassed = assertionResults.every((r) => r.passed)
        console.log(`[ExecutionEngine] Step ${i + 1} - Assertions result:`, stepPassed ? 'all passed' : 'some failed')
        assertionResults.forEach((r, idx) => {
          console.log(`[ExecutionEngine] Step ${i + 1} - Assertion ${idx + 1}:`, r.passed ? 'PASS' : 'FAIL', r.assertion.type, r.assertion.field)
        })

        // Extract variables
        let extractedVariables: Record<string, unknown> | undefined
        if (step.extractVariables) {
          extractedVariables = extractVariables(responseBody, step.extractVariables)
          Object.assign(variables, extractedVariables)
          console.log(`[ExecutionEngine] Step ${i + 1} - Extracted variables:`, JSON.stringify(extractedVariables))
        }

        const stepResult: StepResult = {
          stepIndex: i,
          status: stepPassed ? 'passed' : 'failed',
          apiCall,
          assertions: assertionResults,
          extractedVariables,
          duration: Date.now() - stepStartTime,
        }

        stepResults.push(stepResult)
        executionRepository.addStepResult(execution.id, stepResult)
        console.log(`[ExecutionEngine] Step ${i + 1} - Completed with status:`, stepResult.status)

        if (!stepPassed) {
          overallPassed = false
          if (options.stopOnFailure) {
            console.log(`[ExecutionEngine] Step ${i + 1} - stopOnFailure is true, breaking loop`)
            break
          }
        }
      } catch (error) {
        console.error(`[ExecutionEngine] Step ${i + 1} - Exception caught:`, error)
        const errorResult: StepResult = {
          stepIndex: i,
          status: 'failed',
          assertions: [],
          error: error instanceof Error ? error.message : 'Step execution error',
          duration: Date.now() - stepStartTime,
        }
        stepResults.push(errorResult)
        executionRepository.addStepResult(execution.id, errorResult)
        overallPassed = false

        if (options.stopOnFailure) {
          console.log(`[ExecutionEngine] stopOnFailure is true, breaking loop due to error`)
          break
        }
      }
    }

    const duration = Date.now() - startTime
    const finalStatus: 'passed' | 'failed' = overallPassed ? 'passed' : 'failed'

    console.log('[ExecutionEngine] All steps completed. Final status:', finalStatus)
    console.log('[ExecutionEngine] Total duration:', duration, 'ms')
    console.log('[ExecutionEngine] Step results summary:', stepResults.map(s => `Step ${s.stepIndex + 1}: ${s.status}`).join(', '))

    // Update execution result
    console.log('[ExecutionEngine] Updating execution result...')
    try {
      executionRepository.updateResult(execution.id, {
        status: finalStatus,
        steps: stepResults,
        duration,
      })
      console.log('[ExecutionEngine] Execution result updated successfully')
    } catch (error) {
      console.error('[ExecutionEngine] Failed to update execution result:', error)
      throw error
    }

    const result = {
      id: execution.id,
      testCaseId: testCase.id,
      testCaseName: testCase.name,
      environment: options.baseUrl,
      status: finalStatus,
      steps: stepResults,
      duration,
      startedAt: execution.startedAt,
      finishedAt: Date.now(),
    }

    console.log('[ExecutionEngine] Returning execution result:', result.id, result.status)
    return result
  }

  /**
   * Execute multiple test cases
   */
  async executeBatch(
    testCases: TestCaseDefinition[],
    options: BatchExecutionOptions
  ): Promise<ExecutionResult[]> {
    if (options.mode === 'sequential') {
      // Sequential execution
      const results: ExecutionResult[] = []
      for (const testCase of testCases) {
        const result = await this.execute(testCase, options)
        results.push(result)
      }
      return results
    } else {
      // Parallel execution
      const concurrency = options.concurrency || 5
      const results: ExecutionResult[] = []
      const queue = [...testCases]

      const executeNext = async (): Promise<void> => {
        while (queue.length > 0) {
          const testCase = queue.shift()
          if (testCase) {
            const result = await this.execute(testCase, options)
            results.push(result)
          }
        }
      }

      // Create worker promises
      const workers = Array(Math.min(concurrency, testCases.length))
        .fill(null)
        .map(() => executeNext())

      await Promise.all(workers)

      // Sort results by original order
      return results.sort((a, b) => {
        const indexA = testCases.findIndex((tc) => tc.id === a.testCaseId)
        const indexB = testCases.findIndex((tc) => tc.id === b.testCaseId)
        return indexA - indexB
      })
    }
  }
}

// Export singleton instance
export const executionEngine = new ExecutionEngine()
