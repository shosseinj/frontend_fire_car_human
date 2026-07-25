import type { DeveloperEndpoint } from "../types";
import type { FrontendModuleContract } from "./types";

export type BackendAuditModule = {
  key: string;
  title: string;
  endpoints: DeveloperEndpoint[];
  endpointCount: number;
  contractKeys: string[];
  smokeEndpoint: DeveloperEndpoint | null;
};

const normalizeEndpointPath = (path: string) => {
  const normalized = path
    .trim()
    .replace(/\{[^}]+\}/g, "{parameter}")
    .replace(/\/+$/, "");
  return normalized || "/";
};

export const endpointSignature = (method: string, path: string) =>
  `${method.toUpperCase()}::${normalizeEndpointPath(path)}`;

const binaryLikePath = /\/(?:content|download|stream)(?:\/|$)/i;

export const isSafeBackendSmokeEndpoint = (endpoint: DeveloperEndpoint) =>
  endpoint.method === "GET" &&
  endpoint.parameters.path.length === 0 &&
  !binaryLikePath.test(endpoint.path);

const requiredQueryCount = (endpoint: DeveloperEndpoint) =>
  endpoint.parameters.query.filter((parameter) => parameter.required).length;

export const selectBackendSmokeEndpoint = (endpoints: DeveloperEndpoint[]) => {
  const httpEndpoint = [...endpoints]
    .filter(isSafeBackendSmokeEndpoint)
    .sort((left, right) => {
      const requiredDifference = requiredQueryCount(left) - requiredQueryCount(right);
      if (requiredDifference !== 0) return requiredDifference;
      const queryDifference = left.parameters.query.length - right.parameters.query.length;
      if (queryDifference !== 0) return queryDifference;
      const pathDifference = left.path.length - right.path.length;
      if (pathDifference !== 0) return pathDifference;
      return left.path.localeCompare(right.path, "en");
    })[0];
  if (httpEndpoint) return httpEndpoint;
  return endpoints.find((endpoint) => endpoint.method === "WEBSOCKET" && endpoint.parameters.path.length === 0) ?? null;
};

export const buildBackendAuditModules = (
  endpoints: DeveloperEndpoint[],
  contracts: FrontendModuleContract[],
): BackendAuditModule[] => {
  const contractOrder = new Map(contracts.map((contract, index) => [contract.key, index]));
  const contractsByEndpoint = new Map<string, Set<string>>();

  for (const contract of contracts) {
    for (const endpoint of Object.values(contract.endpoints)) {
      if (!endpoint) continue;
      const signature = endpointSignature(endpoint.method, endpoint.path);
      const keys = contractsByEndpoint.get(signature) ?? new Set<string>();
      keys.add(contract.key);
      contractsByEndpoint.set(signature, keys);
    }
  }

  const grouped = new Map<string, {
    key: string;
    title: string;
    endpoints: DeveloperEndpoint[];
    contractKeys: Set<string>;
  }>();

  for (const endpoint of endpoints) {
    const module = grouped.get(endpoint.app_key) ?? {
      key: endpoint.app_key,
      title: endpoint.app_title,
      endpoints: [],
      contractKeys: new Set<string>(),
    };
    module.endpoints.push(endpoint);
    for (const contractKey of contractsByEndpoint.get(endpointSignature(endpoint.method, endpoint.path)) ?? []) {
      module.contractKeys.add(contractKey);
    }
    grouped.set(endpoint.app_key, module);
  }

  return Array.from(grouped.values())
    .map((module) => {
      const sortedEndpoints = [...module.endpoints].sort((left, right) =>
        left.path.localeCompare(right.path, "en") || left.method.localeCompare(right.method, "en"));
      return {
        key: module.key,
        title: module.title,
        endpoints: sortedEndpoints,
        endpointCount: sortedEndpoints.length,
        contractKeys: [...module.contractKeys].sort(
          (left, right) => (contractOrder.get(left) ?? Number.MAX_SAFE_INTEGER) - (contractOrder.get(right) ?? Number.MAX_SAFE_INTEGER),
        ),
        smokeEndpoint: selectBackendSmokeEndpoint(sortedEndpoints),
      };
    })
    .sort((left, right) => left.title.localeCompare(right.title, "fa"));
};

export const selectFrontendContractsForBackendModules = (
  modules: BackendAuditModule[],
  selectedModuleKeys: string[],
  contracts: FrontendModuleContract[],
) => {
  const selectedSet = new Set(selectedModuleKeys);
  const selectedModules = modules.filter((module) => selectedSet.has(module.key));
  const completeBackendSelection = modules.length > 0 && selectedModules.length === modules.length;
  const selectedContractKeys = new Set(selectedModules.flatMap((module) => module.contractKeys));

  return contracts.filter((contract) => completeBackendSelection || selectedContractKeys.has(contract.key));
};

export const mapLegacyContractKeysToBackendModules = (
  modules: BackendAuditModule[],
  keys: string[],
) => {
  const requested = new Set(keys);
  return modules
    .filter((module) => module.contractKeys.some((contractKey) => requested.has(contractKey)))
    .map((module) => module.key);
};
