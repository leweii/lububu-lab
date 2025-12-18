/**
 * Test script for Google AI (Vertex AI) connection
 * Run with: npx tsx test-google-ai.ts
 */

import * as crypto from 'crypto'
import * as fs from 'fs'

interface ServiceAccountKey {
  type: string
  project_id: string
  private_key_id: string
  private_key: string
  client_email: string
  client_id: string
  auth_uri: string
  token_uri: string
}

// Configuration
const CONFIG = {
  projectId: 'qyh628-claude',
  location: 'us-central1',
  model: 'gemini-2.0-flash-001',
  serviceAccountKeyPath: './chancetop_qyh628-claude-f564c55e2201.json'
}

async function getAccessToken(serviceAccount: ServiceAccountKey): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const header = {
    alg: 'RS256',
    typ: 'JWT',
  }
  const payload = {
    iss: serviceAccount.client_email,
    scope: 'https://www.googleapis.com/auth/cloud-platform',
    aud: serviceAccount.token_uri,
    iat: now,
    exp: now + 3600,
  }

  const headerB64 = Buffer.from(JSON.stringify(header)).toString('base64url')
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signatureInput = `${headerB64}.${payloadB64}`

  const sign = crypto.createSign('RSA-SHA256')
  sign.update(signatureInput)
  const signature = sign.sign(serviceAccount.private_key, 'base64url')

  const jwt = `${signatureInput}.${signature}`

  console.log('Exchanging JWT for access token...')
  const tokenResponse = await fetch(serviceAccount.token_uri, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  })

  if (!tokenResponse.ok) {
    const errorText = await tokenResponse.text()
    throw new Error(`Failed to get access token: ${tokenResponse.status} - ${errorText}`)
  }

  const tokenData = await tokenResponse.json() as { access_token: string; expires_in: number }
  console.log('Access token obtained successfully!')
  return tokenData.access_token
}

async function testVertexAI() {
  console.log('=== Google AI (Vertex AI) Connection Test ===\n')

  // Load service account key
  console.log('Loading service account key...')
  const keyContent = fs.readFileSync(CONFIG.serviceAccountKeyPath, 'utf-8')
  const serviceAccount = JSON.parse(keyContent) as ServiceAccountKey

  console.log(`Service Account: ${serviceAccount.client_email}`)
  console.log(`Service Account Project: ${serviceAccount.project_id}`)
  console.log(`Target Project: ${CONFIG.projectId}`)
  console.log(`Location: ${CONFIG.location}`)
  console.log(`Model: ${CONFIG.model}\n`)

  // Get access token
  const accessToken = await getAccessToken(serviceAccount)

  // Build URL
  const url = `https://${CONFIG.location}-aiplatform.googleapis.com/v1/projects/${CONFIG.projectId}/locations/${CONFIG.location}/publishers/google/models/${CONFIG.model}:generateContent`

  console.log(`\nRequest URL: ${url}\n`)

  // Make test request
  console.log('Sending test request...')
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: 'Say hello in one word.' }] }],
      generationConfig: {
        maxOutputTokens: 10,
      },
    }),
  })

  console.log(`Response Status: ${response.status}`)

  const responseText = await response.text()

  if (!response.ok) {
    console.error('\nError Response:')
    console.error(responseText)

    // Parse error for more details
    try {
      const errorJson = JSON.parse(responseText)
      if (errorJson.error) {
        console.error(`\nError Code: ${errorJson.error.code}`)
        console.error(`Error Message: ${errorJson.error.message}`)
        console.error(`Error Status: ${errorJson.error.status}`)
      }
    } catch {}

    return false
  }

  console.log('\nSuccess! Response:')
  const data = JSON.parse(responseText)
  console.log(JSON.stringify(data, null, 2))

  if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
    console.log(`\nModel Response: "${data.candidates[0].content.parts[0].text}"`)
  }

  return true
}

// Run test
testVertexAI()
  .then(success => {
    console.log(`\n=== Test ${success ? 'PASSED' : 'FAILED'} ===`)
    process.exit(success ? 0 : 1)
  })
  .catch(error => {
    console.error('\nTest failed with error:', error)
    process.exit(1)
  })
