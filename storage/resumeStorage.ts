import { z } from 'zod';
import type { ResumeData } from '../types';
import {
  legacyResumeDataToWorkspace,
  LegacyResumeDataSchema,
  masterResumeToLegacyResumeData,
  type MasterResume,
  ResumeWorkspaceV1Schema,
  TailoredResumeVersionSchema,
  type TailoredResumeVersion,
  type ResumeWorkspaceV1,
} from '../schemas/resumeWorkspace';

export const LEGACY_RESUME_DATA_KEY = 'smartResumeData';
export const RESUME_WORKSPACE_V1_KEY = 'smartResumeWorkspaceV1';

const STORAGE_METADATA_KEY = '__smartResumeStorageV1';
const PHOTO_ASSET_REFERENCE_PREFIX = 'smartresume-photo-asset:';

const StoredWorkspaceAssetsSchema = z
  .object({
    formatVersion: z.literal(1),
    photoAssets: z.record(z.string(), z.string().startsWith('data:image/')),
  })
  .strict();

export class ResumeStorageQuotaError extends Error {
  constructor() {
    super(
      '浏览器本地存储空间不足，无法创建 JD 版本。当前 Master Resume 未被覆盖；请重新上传较小的照片后再试。',
    );
    this.name = 'ResumeStorageQuotaError';
  }
}

export type StorageSource = 'workspace' | 'legacy-migrated' | 'legacy-existing-workspace' | 'fallback';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LoadResumeDataResult {
  resumeData: ResumeData;
  workspace: ResumeWorkspaceV1 | null;
  source: StorageSource;
  migrated: boolean;
}

const safeJsonParse = (raw: string | null): unknown => {
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const stableHash = (value: string) => {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(36);
};

const mapMasterResumePhoto = (
  masterResume: MasterResume,
  mapPhotoUrl: (photoUrl: string | null) => string | null,
): MasterResume => ({
  ...masterResume,
  basics: {
    ...masterResume.basics,
    photoUrl: mapPhotoUrl(masterResume.basics.photoUrl),
  },
});

const mapWorkspacePhotos = (
  workspace: ResumeWorkspaceV1,
  mapPhotoUrl: (photoUrl: string | null) => string | null,
): ResumeWorkspaceV1 => ({
  ...workspace,
  masterResume: mapMasterResumePhoto(workspace.masterResume, mapPhotoUrl),
  tailoredVersions: workspace.tailoredVersions.map((version) => ({
    ...version,
    resumeSnapshot: mapMasterResumePhoto(version.resumeSnapshot, mapPhotoUrl),
  })),
});

const withoutStorageMetadata = (masterResume: MasterResume): MasterResume => {
  const unclassified = { ...masterResume.metadata.unclassified };
  delete unclassified[STORAGE_METADATA_KEY];

  return {
    ...masterResume,
    metadata: {
      ...masterResume.metadata,
      unclassified,
    },
  };
};

const stripStorageMetadata = (workspace: ResumeWorkspaceV1): ResumeWorkspaceV1 => ({
  ...workspace,
  masterResume: withoutStorageMetadata(workspace.masterResume),
  tailoredVersions: workspace.tailoredVersions.map((version) => ({
    ...version,
    resumeSnapshot: withoutStorageMetadata(version.resumeSnapshot),
  })),
});

const compactWorkspacePhotos = (workspace: ResumeWorkspaceV1): ResumeWorkspaceV1 => {
  const cleanWorkspace = stripStorageMetadata(workspace);
  const photoAssets: Record<string, string> = {};
  const assetIdByPhoto = new Map<string, string>();

  const compactPhotoUrl = (photoUrl: string | null) => {
    if (!photoUrl?.startsWith('data:image/')) return photoUrl;

    const existingAssetId = assetIdByPhoto.get(photoUrl);
    if (existingAssetId) return `${PHOTO_ASSET_REFERENCE_PREFIX}${existingAssetId}`;

    const baseAssetId = `photo_${stableHash(photoUrl)}_${photoUrl.length}`;
    let assetId = baseAssetId;
    let collisionIndex = 1;

    while (photoAssets[assetId] && photoAssets[assetId] !== photoUrl) {
      assetId = `${baseAssetId}_${collisionIndex}`;
      collisionIndex += 1;
    }

    photoAssets[assetId] = photoUrl;
    assetIdByPhoto.set(photoUrl, assetId);
    return `${PHOTO_ASSET_REFERENCE_PREFIX}${assetId}`;
  };

  const compactedWorkspace = mapWorkspacePhotos(cleanWorkspace, compactPhotoUrl);
  if (Object.keys(photoAssets).length === 0) return compactedWorkspace;

  return {
    ...compactedWorkspace,
    masterResume: {
      ...compactedWorkspace.masterResume,
      metadata: {
        ...compactedWorkspace.masterResume.metadata,
        unclassified: {
          ...compactedWorkspace.masterResume.metadata.unclassified,
          [STORAGE_METADATA_KEY]: StoredWorkspaceAssetsSchema.parse({
            formatVersion: 1,
            photoAssets,
          }),
        },
      },
    },
  };
};

const hydrateWorkspacePhotos = (workspace: ResumeWorkspaceV1): ResumeWorkspaceV1 | null => {
  const storedAssets = workspace.masterResume.metadata.unclassified[STORAGE_METADATA_KEY];
  if (storedAssets === undefined) return workspace;

  const parsedAssets = StoredWorkspaceAssetsSchema.safeParse(storedAssets);
  if (!parsedAssets.success) return null;

  let missingAsset = false;
  const hydratedWorkspace = mapWorkspacePhotos(workspace, (photoUrl) => {
    if (!photoUrl?.startsWith(PHOTO_ASSET_REFERENCE_PREFIX)) return photoUrl;

    const assetId = photoUrl.slice(PHOTO_ASSET_REFERENCE_PREFIX.length);
    const photoAsset = parsedAssets.data.photoAssets[assetId];
    if (!photoAsset) {
      missingAsset = true;
      return photoUrl;
    }

    return photoAsset;
  });

  if (missingAsset) return null;
  return ResumeWorkspaceV1Schema.parse(stripStorageMetadata(hydratedWorkspace));
};

const isQuotaExceededError = (error: unknown) => {
  if (!error || typeof error !== 'object') return false;

  const candidate = error as { code?: number; name?: string };
  return (
    candidate.name === 'QuotaExceededError' ||
    candidate.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    candidate.code === 22 ||
    candidate.code === 1014
  );
};

export const readResumeWorkspaceV1 = (storage: StorageLike): ResumeWorkspaceV1 | null => {
  const parsed = safeJsonParse(storage.getItem(RESUME_WORKSPACE_V1_KEY));
  const result = ResumeWorkspaceV1Schema.safeParse(parsed);
  if (!result.success) return null;

  return hydrateWorkspacePhotos(result.data);
};

export const readLegacyResumeData = (storage: StorageLike): ResumeData | null => {
  const parsed = safeJsonParse(storage.getItem(LEGACY_RESUME_DATA_KEY));
  const result = LegacyResumeDataSchema.safeParse(parsed);
  return result.success ? result.data : null;
};

export const writeResumeWorkspaceV1 = (
  storage: StorageLike,
  workspace: ResumeWorkspaceV1,
): ResumeWorkspaceV1 => {
  const parsedWorkspace = ResumeWorkspaceV1Schema.parse(workspace);
  const persistedWorkspace = ResumeWorkspaceV1Schema.parse(compactWorkspacePhotos(parsedWorkspace));

  try {
    storage.setItem(RESUME_WORKSPACE_V1_KEY, JSON.stringify(persistedWorkspace));
  } catch (error) {
    if (isQuotaExceededError(error)) throw new ResumeStorageQuotaError();
    throw error;
  }

  return parsedWorkspace;
};

export const writeLegacyResumeData = (storage: StorageLike, resumeData: ResumeData): ResumeData => {
  const parsedResumeData = LegacyResumeDataSchema.parse(resumeData);
  storage.setItem(LEGACY_RESUME_DATA_KEY, JSON.stringify(parsedResumeData));
  return parsedResumeData;
};

export const migrateLegacyResumeDataToWorkspace = (
  storage: StorageLike,
  timestamp = new Date().toISOString(),
): ResumeWorkspaceV1 | null => {
  const legacyResumeData = readLegacyResumeData(storage);
  if (!legacyResumeData) return null;

  const workspace = legacyResumeDataToWorkspace(legacyResumeData, timestamp);
  return writeResumeWorkspaceV1(storage, workspace);
};

export const loadResumeDataForEditor = (
  storage: StorageLike,
  fallbackResumeData: ResumeData,
  timestamp = new Date().toISOString(),
): LoadResumeDataResult => {
  const existingWorkspace = readResumeWorkspaceV1(storage);
  if (existingWorkspace) {
    return {
      resumeData: masterResumeToLegacyResumeData(existingWorkspace.masterResume),
      workspace: existingWorkspace,
      source: 'workspace',
      migrated: false,
    };
  }

  const legacyResumeData = readLegacyResumeData(storage);
  if (legacyResumeData) {
    const migratedWorkspace = writeResumeWorkspaceV1(
      storage,
      legacyResumeDataToWorkspace(legacyResumeData, timestamp),
    );

    return {
      resumeData: legacyResumeData,
      workspace: migratedWorkspace,
      source: 'legacy-migrated',
      migrated: true,
    };
  }

  return {
    resumeData: fallbackResumeData,
    workspace: null,
    source: 'fallback',
    migrated: false,
  };
};

export const clearResumeStorage = (storage: StorageLike) => {
  storage.removeItem(LEGACY_RESUME_DATA_KEY);
  storage.removeItem(RESUME_WORKSPACE_V1_KEY);
};

export const saveMasterResumeData = (
  storage: StorageLike,
  resumeData: ResumeData,
  timestamp = new Date().toISOString(),
): ResumeWorkspaceV1 => {
  const parsedResumeData = writeLegacyResumeData(storage, resumeData);
  const existingWorkspace = readResumeWorkspaceV1(storage);
  const nextWorkspace = legacyResumeDataToWorkspace(parsedResumeData, timestamp);

  if (existingWorkspace?.masterResume.id === nextWorkspace.masterResume.id) {
    nextWorkspace.tailoredVersions = existingWorkspace.tailoredVersions;
    nextWorkspace.createdAt = existingWorkspace.createdAt;
  }

  return writeResumeWorkspaceV1(storage, {
    ...nextWorkspace,
    updatedAt: timestamp,
  });
};

export const saveTailoredResumeVersion = (
  storage: StorageLike,
  tailoredVersion: TailoredResumeVersion,
  timestamp = new Date().toISOString(),
): ResumeWorkspaceV1 => {
  const parsedVersion = TailoredResumeVersionSchema.parse(tailoredVersion);
  const existingWorkspace = readResumeWorkspaceV1(storage);

  if (!existingWorkspace) {
    throw new Error('Cannot save tailored version before Master Resume workspace exists.');
  }

  if (existingWorkspace.masterResume.id !== parsedVersion.masterResumeId) {
    throw new Error('Tailored version does not belong to the current Master Resume.');
  }

  const remainingVersions = existingWorkspace.tailoredVersions.filter(
    (version) => version.id !== parsedVersion.id,
  );

  return writeResumeWorkspaceV1(storage, {
    ...existingWorkspace,
    tailoredVersions: [...remainingVersions, parsedVersion],
    updatedAt: timestamp,
  });
};
