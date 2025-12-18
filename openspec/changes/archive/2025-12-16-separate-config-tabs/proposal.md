# Proposal: Separate Config Tabs & Google AI Support

## Summary
Refactor the Settings page to separate LLM configuration and Target System configuration into distinct tabs, and add support for Google AI models (Gemini).

## Motivation
Currently, the Settings page has two tabs:
1. MCP Server
2. General Settings (contains both LLM config and Target System config in cards)

This proposal:
1. Separates LLM configuration and Target System configuration into their own dedicated tabs for clearer organization
2. Adds support for Google AI (Gemini) models as a new LLM provider option

## Scope

### In Scope
- Create dedicated "LLM配置" tab with provider selection and model configuration
- Create dedicated "目标系统" tab for target API configuration
- Add Google AI (Gemini) as a new provider option
- Support Gemini model variants (gemini-2.0-flash, gemini-1.5-pro, etc.)
- Dynamic model list based on selected provider

### Out of Scope
- Environment management (multi-environment switching) - separate feature
- LLM API key encryption (already covered in existing spec)
- Proxy configuration for LLM calls

## User Experience

### Settings Page Tabs (New Structure)
1. **MCP Server** - Existing MCP configuration
2. **LLM配置** - LLM provider and model settings
3. **目标系统** - Target API base URL and headers

### LLM Configuration Tab
- Provider dropdown: OpenAI, Anthropic Claude, Google AI (Gemini), Ollama
- API Key input (password field)
- Model selection (dynamic based on provider)
- Optional: Custom endpoint URL for proxy/compatible APIs

### Target System Tab
- Base URL input
- Default headers configuration
- Connection test button

## Dependencies
- Existing: `llm-integration` spec (MODIFIED)
- Existing: `environment-config` spec (referenced but not modified)

## Risks
- **Low**: Breaking change to settings storage format
  - Mitigation: Maintain backward compatibility, migrate existing settings

## Success Criteria
- Settings page shows 3 distinct tabs
- Google AI provider works with valid API key
- Existing OpenAI/Claude/Ollama configurations continue to work
- Settings persist correctly after save
