import { queryOptions } from "@tanstack/react-query";

import type { ChaptarrFormat, LibraryService } from "#/lib/schemas/settings";

import {
  getChaptarrOptions,
  getChaptarrWebhookUrl,
  getLibraries,
  getServiceSettings,
  getUserSettings,
  testMetadataProviders,
} from "#/functions/settings.functions";

export const settingsKeys = {
  all: ["settings"] as const,
  services: () => [...settingsKeys.all, "services"] as const,
  chaptarrOptions: (format: ChaptarrFormat) =>
    [...settingsKeys.all, "chaptarr", "options", format] as const,
  chaptarrWebhook: () => [...settingsKeys.all, "chaptarr", "webhook"] as const,
  libraries: (service: LibraryService) => [...settingsKeys.all, "libraries", service] as const,
  users: () => [...settingsKeys.all, "users"] as const,
  metadataStatus: () => [...settingsKeys.all, "metadata", "status"] as const,
};

export const librariesQuery = (service: LibraryService) =>
  queryOptions({
    queryKey: settingsKeys.libraries(service),
    queryFn: () => getLibraries({ data: { service } }),
  });

export const userSettingsQuery = () =>
  queryOptions({ queryKey: settingsKeys.users(), queryFn: () => getUserSettings() });

/**
 * Whether Audible and Hardcover answer, tested when Settings → Metadata opens (one small
 * request each) and again after a save there, which invalidates every settings key.
 */
export const metadataStatusQuery = () =>
  queryOptions({
    queryKey: settingsKeys.metadataStatus(),
    queryFn: () => testMetadataProviders(),
    staleTime: 5 * 60_000,
    retry: false,
  });

export const serviceSettingsQuery = () =>
  queryOptions({ queryKey: settingsKeys.services(), queryFn: () => getServiceSettings() });

export const chaptarrOptionsQuery = (format: ChaptarrFormat) =>
  queryOptions({
    queryKey: settingsKeys.chaptarrOptions(format),
    queryFn: () => getChaptarrOptions({ data: { format } }),
    staleTime: 60_000,
  });

export const chaptarrWebhookQuery = () =>
  queryOptions({
    queryKey: settingsKeys.chaptarrWebhook(),
    queryFn: () => getChaptarrWebhookUrl(),
    staleTime: Infinity,
  });
