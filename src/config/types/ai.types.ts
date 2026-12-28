export type BuiltinAiProviderId =
  | "openai"
  | "claude"
  | "gemini"
  | "deepseek"
  | "qwen"
  | "openrouter"
  | "opencode"
  | "yandex"
  | "mock";

export type AiProviderId = BuiltinAiProviderId | "custom" | string;

export interface CustomAiProvider {
  id: string;
  name: string;
  iconSrc?: string;
  baseUrl: string;
  apiKey: string;
  models: string[];
  selectedModel: string;
  createdAt?: number;
}

export interface StandardProviderConfig {
  apiKey: string;
  selectedModel: string;
  models: string[];
  baseUrl?: string;
}

export interface CustomProviderConfig extends StandardProviderConfig {
  baseUrl: string;
}

export interface AiSettingsData {
  activeProviderId: AiProviderId;
  systemPrompt: string;
  providers: {
    openai: StandardProviderConfig;
    claude: StandardProviderConfig;
    gemini: StandardProviderConfig;
    deepseek: StandardProviderConfig;
    qwen: StandardProviderConfig;
    openrouter: StandardProviderConfig;
    opencode: StandardProviderConfig;
    yandex: StandardProviderConfig;
    custom?: CustomProviderConfig;
    mock: StandardProviderConfig;
    [key: string]: (StandardProviderConfig & { baseUrl?: string }) | undefined;
  };
  customProviders: CustomAiProvider[];
}

export interface AiSettingsStore extends AiSettingsData {
  setActiveProvider: (id: AiProviderId) => void;
  setProviderApiKey: (id: AiProviderId, apiKey: string) => void;
  setProviderModel: (id: AiProviderId, model: string) => void;
  addProviderModel: (id: AiProviderId, model: string) => void;
  removeProviderModel: (id: AiProviderId, model: string) => void;
  setCustomProviderConfig: (config: Partial<CustomProviderConfig>) => void;
  addCustomProvider: (provider: Omit<CustomAiProvider, "id"> & { id?: string }) => string;
  updateCustomProvider: (id: string, updates: Partial<CustomAiProvider>) => void;
  deleteCustomProvider: (id: string) => void;
  setSystemPrompt: (prompt: string) => void;
  resetSystemPrompt: () => void;
  resetToDefaults: () => void;
  importSettings: (data: any) => void;
}

export interface SystemPromptPreset {
  id: string;
  name: string;
  prompt: string;
}

export interface ProviderMeta {
  id: AiProviderId;
  name: string;
  isCustom?: boolean;
  isDevOnly?: boolean;
  iconSrc?: string;
  placeholderKey: string;
  keyHelpUrl?: string;
  defaultBaseUrl?: string;
  requiresKey?: boolean;
}

export interface GenerateTextOptions {
  provider: AiProviderId;
  model: string;
  prompt: string;
  systemPrompt?: string;
  noteContext?: string;
  documentTitle?: string;
  apiKey?: string;
  baseUrl?: string;
  signal?: AbortSignal;
}



