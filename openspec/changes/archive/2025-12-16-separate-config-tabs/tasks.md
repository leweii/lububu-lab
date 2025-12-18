# Tasks: Separate Config Tabs & Google AI Support

## 1. Settings Page UI Refactoring
- [x] 1.1 Create `LLMConfigPanel` component for LLM provider settings
- [x] 1.2 Create `TargetSystemPanel` component for target API settings
- [x] 1.3 Refactor `SettingsPage.tsx` to use 3 tabs (MCP, LLM, Target System)
- [x] 1.4 Add provider-specific model lists (dynamic dropdown)

## 2. Google AI Provider Support
- [x] 2.1 Add Google AI provider type to settings schema
- [x] 2.2 Define Gemini model options (gemini-2.0-flash, gemini-1.5-pro, gemini-1.5-flash, etc.)
- [x] 2.3 Implement Google AI API client service
- [x] 2.4 Add connection validation for Google AI

## 3. Settings Storage
- [x] 3.1 Update settings type definitions to separate LLM and Target System
- [x] 3.2 Implement settings migration for backward compatibility
- [x] 3.3 Add IPC handlers for separate config sections

## 4. Integration
- [x] 4.1 Update Agent mode to use new LLM config structure
- [x] 4.2 Ensure Skill test panel uses new Target System config
- [x] 4.3 Add Google AI to LLM service factory

## 5. Testing
- [x] 5.1 Unit test for Google AI client
- [x] 5.2 Settings migration test
- [x] 5.3 Manual verification of all LLM providers
