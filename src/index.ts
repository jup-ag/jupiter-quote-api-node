import { SwapApi } from "../generated/apis/SwapApi";
import {
  ConfigurationParameters,
  Configuration,
  HTTPQuery,
  querystring,
} from "../generated/runtime";

// The quote API expects dexes/excludeDexes as one comma-separated value
// (e.g. `excludeDexes=Openbook,Whirlpool`); the generated client's default
// serializer repeats the key instead, which the server ignores (#21).
// Join only those two keys, encoding each label so spaces/`&`/`=` inside a
// label cannot smuggle extra params. Also accepts the pre-joined string the
// regenerated client (swagger `explode: false`) produces, keeping the comma
// separator literal instead of `%2C`. Param order is preserved.
const COMMA_JOINED_KEYS = new Set(["dexes", "excludeDexes"]);

const defaultQueryParamsStringify = (params: HTTPQuery): string => {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (COMMA_JOINED_KEYS.has(key) && (Array.isArray(value) || typeof value === "string")) {
      const labels = Array.isArray(value) ? value.map(String) : value.split(",");
      const nonEmpty = labels.filter((label) => label.length > 0);
      if (nonEmpty.length > 0) {
        parts.push(
          `${encodeURIComponent(key)}=${nonEmpty.map(encodeURIComponent).join(",")}`,
        );
      }
    } else {
      parts.push(querystring({ [key]: value }));
    }
  }
  return parts.filter((part) => part.length > 0).join("&");
};

// Define server URLs
const PUBLIC_SERVER_URL = "https://lite-api.jup.ag/swap/v1";
const API_KEY_SERVER_URL = "https://api.jup.ag/swap/v1";

/**
 * Creates a Jupiter API client with optional API key support
 * @param config Configuration parameters
 * @returns SwapApi instance
 */
export const createJupiterApiClient = (config?: ConfigurationParameters) => {
  // Determine which server URL to use based on whether an API key is provided
  const hasApiKey = config?.apiKey !== undefined;
  
  // Create a new configuration with the appropriate base path
  const configWithServer: ConfigurationParameters = {
    ...config,
    basePath: hasApiKey ? API_KEY_SERVER_URL : PUBLIC_SERVER_URL,
    headers: hasApiKey ? { 'x-api-key': config?.apiKey as string } : undefined,
    // A caller-supplied serializer still wins.
    queryParamsStringify: config?.queryParamsStringify ?? defaultQueryParamsStringify
  };
  
  return new SwapApi(new Configuration(configWithServer));
};

export * from "../generated";
