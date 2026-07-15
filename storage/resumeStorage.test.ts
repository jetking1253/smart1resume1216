import { describe, expect, it } from 'vitest';
import { INITIAL_DATA } from '../constants';
import { legacyResumeDataToWorkspace } from '../schemas/resumeWorkspace';
import {
  clearResumeStorage,
  LEGACY_RESUME_DATA_KEY,
  loadResumeDataForEditor,
  readLegacyResumeData,
  readResumeWorkspaceV1,
  RESUME_WORKSPACE_V1_KEY,
  ResumeStorageQuotaError,
  saveMasterResumeData,
  saveTailoredResumeVersion,
  type StorageLike,
  writeResumeWorkspaceV1,
} from './resumeStorage';

const timestamp = '2026-07-07T00:00:00.000Z';

class MemoryStorage implements StorageLike {
  protected values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  removeItem(key: string) {
    this.values.delete(key);
  }

  has(key: string) {
    return this.values.has(key);
  }
}

class QuotaStorage extends MemoryStorage {
  constructor(private quota: number) {
    super();
  }

  setQuota(quota: number) {
    this.quota = quota;
  }

  override setItem(key: string, value: string) {
    const nextValues = new Map(this.values);
    nextValues.set(key, value);
    const nextSize = Array.from(nextValues.entries()).reduce(
      (total, [storedKey, storedValue]) => total + storedKey.length + storedValue.length,
      0,
    );

    if (nextSize > this.quota) {
      const error = new Error('Storage quota exceeded.');
      error.name = 'QuotaExceededError';
      throw error;
    }

    super.setItem(key, value);
  }
}

describe('resume storage migration', () => {
  it('returns fallback data for empty storage without writing keys', () => {
    const storage = new MemoryStorage();
    const result = loadResumeDataForEditor(storage, INITIAL_DATA, timestamp);

    expect(result.source).toBe('fallback');
    expect(result.migrated).toBe(false);
    expect(result.resumeData).toBe(INITIAL_DATA);
    expect(storage.has(LEGACY_RESUME_DATA_KEY)).toBe(false);
    expect(storage.has(RESUME_WORKSPACE_V1_KEY)).toBe(false);
  });

  it('migrates valid legacy ResumeData once without deleting the legacy key', () => {
    const storage = new MemoryStorage();
    storage.setItem(LEGACY_RESUME_DATA_KEY, JSON.stringify(INITIAL_DATA));

    const firstLoad = loadResumeDataForEditor(storage, INITIAL_DATA, timestamp);
    const secondLoad = loadResumeDataForEditor(storage, INITIAL_DATA, timestamp);

    expect(firstLoad.source).toBe('legacy-migrated');
    expect(firstLoad.migrated).toBe(true);
    expect(firstLoad.resumeData).toEqual(INITIAL_DATA);
    expect(storage.has(LEGACY_RESUME_DATA_KEY)).toBe(true);
    expect(storage.has(RESUME_WORKSPACE_V1_KEY)).toBe(true);

    expect(secondLoad.source).toBe('workspace');
    expect(secondLoad.migrated).toBe(false);
    expect(secondLoad.resumeData.personal.fullName).toBe(INITIAL_DATA.personal.fullName);
  });

  it('does not crash or migrate malformed legacy JSON', () => {
    const storage = new MemoryStorage();
    storage.setItem(LEGACY_RESUME_DATA_KEY, '{bad json');

    const result = loadResumeDataForEditor(storage, INITIAL_DATA, timestamp);

    expect(result.source).toBe('fallback');
    expect(result.migrated).toBe(false);
    expect(storage.has(RESUME_WORKSPACE_V1_KEY)).toBe(false);
  });

  it('does not migrate partial invalid legacy data', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      LEGACY_RESUME_DATA_KEY,
      JSON.stringify({
        personal: {
          fullName: 'Only Name',
        },
      }),
    );

    const result = loadResumeDataForEditor(storage, INITIAL_DATA, timestamp);

    expect(result.source).toBe('fallback');
    expect(readLegacyResumeData(storage)).toBeNull();
    expect(readResumeWorkspaceV1(storage)).toBeNull();
  });

  it('loads existing ResumeWorkspaceV1 without touching legacy data', () => {
    const storage = new MemoryStorage();
    const workspace = legacyResumeDataToWorkspace(INITIAL_DATA, timestamp);
    storage.setItem(RESUME_WORKSPACE_V1_KEY, JSON.stringify(workspace));
    storage.setItem(
      LEGACY_RESUME_DATA_KEY,
      JSON.stringify({
        ...INITIAL_DATA,
        personal: { ...INITIAL_DATA.personal, fullName: 'Older Legacy Name' },
      }),
    );

    const result = loadResumeDataForEditor(storage, INITIAL_DATA, timestamp);

    expect(result.source).toBe('workspace');
    expect(result.migrated).toBe(false);
    expect(result.resumeData.personal.fullName).toBe(INITIAL_DATA.personal.fullName);
    expect(readLegacyResumeData(storage)?.personal.fullName).toBe('Older Legacy Name');
  });

  it('clears both legacy and workspace keys on reset', () => {
    const storage = new MemoryStorage();
    storage.setItem(LEGACY_RESUME_DATA_KEY, JSON.stringify(INITIAL_DATA));
    storage.setItem(
      RESUME_WORKSPACE_V1_KEY,
      JSON.stringify(legacyResumeDataToWorkspace(INITIAL_DATA, timestamp)),
    );

    clearResumeStorage(storage);

    expect(storage.has(LEGACY_RESUME_DATA_KEY)).toBe(false);
    expect(storage.has(RESUME_WORKSPACE_V1_KEY)).toBe(false);
  });

  it('saves confirmed parsed data as both legacy data and Master Resume workspace', () => {
    const storage = new MemoryStorage();
    const confirmedData = {
      ...INITIAL_DATA,
      personal: {
        ...INITIAL_DATA.personal,
        fullName: 'Confirmed Candidate',
      },
    };

    const workspace = saveMasterResumeData(storage, confirmedData, timestamp);

    expect(readLegacyResumeData(storage)?.personal.fullName).toBe('Confirmed Candidate');
    expect(readResumeWorkspaceV1(storage)?.masterResume.basics.fullName).toBe('Confirmed Candidate');
    expect(workspace.updatedAt).toBe(timestamp);
  });

  it('preserves tailored versions when confirmed data keeps the same Master Resume identity', () => {
    const storage = new MemoryStorage();
    const existingWorkspace = legacyResumeDataToWorkspace(INITIAL_DATA, timestamp);
    const tailoredVersion = {
      id: 'tailored_1',
      masterResumeId: existingWorkspace.masterResume.id,
      resumeSnapshot: existingWorkspace.masterResume,
      patches: [],
      createdAt: timestamp,
      updatedAt: timestamp,
      status: 'draft' as const,
    };
    storage.setItem(
      RESUME_WORKSPACE_V1_KEY,
      JSON.stringify({
        ...existingWorkspace,
        tailoredVersions: [tailoredVersion],
      }),
    );

    const savedWorkspace = saveMasterResumeData(storage, INITIAL_DATA, '2026-07-08T00:00:00.000Z');

    expect(savedWorkspace.tailoredVersions).toHaveLength(1);
    expect(savedWorkspace.createdAt).toBe(timestamp);
    expect(savedWorkspace.updatedAt).toBe('2026-07-08T00:00:00.000Z');
  });

  it('saves tailored versions without mutating Master Resume', () => {
    const storage = new MemoryStorage();
    const workspace = saveMasterResumeData(storage, INITIAL_DATA, timestamp);
    const tailoredVersion = {
      id: 'tailored_1',
      masterResumeId: workspace.masterResume.id,
      resumeSnapshot: {
        ...workspace.masterResume,
        skills: [...workspace.masterResume.skills].reverse(),
      },
      patches: [],
      createdAt: timestamp,
      updatedAt: timestamp,
      status: 'draft' as const,
    };

    const savedWorkspace = saveTailoredResumeVersion(storage, tailoredVersion, '2026-07-08T00:00:00.000Z');

    expect(savedWorkspace.masterResume).toEqual(workspace.masterResume);
    expect(savedWorkspace.tailoredVersions).toHaveLength(1);
    expect(savedWorkspace.tailoredVersions[0].resumeSnapshot.skills).toEqual(tailoredVersion.resumeSnapshot.skills);
  });

  it('stores repeated data-image photos once and restores every immutable snapshot', () => {
    const storage = new MemoryStorage();
    const photoUrl = `data:image/png;base64,${'A'.repeat(200_000)}`;
    const resumeData = {
      ...INITIAL_DATA,
      personal: {
        ...INITIAL_DATA.personal,
        photoUrl,
      },
    };
    const workspace = legacyResumeDataToWorkspace(resumeData, timestamp);
    const tailoredVersion = {
      id: 'tailored_photo_1',
      masterResumeId: workspace.masterResume.id,
      resumeSnapshot: workspace.masterResume,
      patches: [],
      createdAt: timestamp,
      updatedAt: timestamp,
      status: 'draft' as const,
    };
    const workspaceWithSnapshot = {
      ...workspace,
      tailoredVersions: [tailoredVersion],
    };

    writeResumeWorkspaceV1(storage, workspaceWithSnapshot);

    const persisted = storage.getItem(RESUME_WORKSPACE_V1_KEY) ?? '';
    const rawWorkspace = JSON.parse(persisted);
    const restored = readResumeWorkspaceV1(storage);

    expect(persisted.split(photoUrl)).toHaveLength(2);
    expect(rawWorkspace.schemaVersion).toBe(1);
    expect(rawWorkspace.masterResume.basics.photoUrl).toMatch(/^smartresume-photo-asset:/);
    expect(rawWorkspace.tailoredVersions[0].resumeSnapshot.basics.photoUrl).toBe(
      rawWorkspace.masterResume.basics.photoUrl,
    );
    expect(restored?.masterResume.basics.photoUrl).toBe(photoUrl);
    expect(restored?.tailoredVersions[0].resumeSnapshot.basics.photoUrl).toBe(photoUrl);
    expect(restored).toEqual(workspaceWithSnapshot);
  });

  it('fits a photo-backed tailored snapshot inside a quota that rejects naive duplication', () => {
    const photoUrl = `data:image/png;base64,${'B'.repeat(200_000)}`;
    const resumeData = {
      ...INITIAL_DATA,
      personal: {
        ...INITIAL_DATA.personal,
        photoUrl,
      },
    };
    const workspace = legacyResumeDataToWorkspace(resumeData, timestamp);
    const workspaceWithSnapshot = {
      ...workspace,
      tailoredVersions: [
        {
          id: 'tailored_quota_1',
          masterResumeId: workspace.masterResume.id,
          resumeSnapshot: workspace.masterResume,
          patches: [],
          createdAt: timestamp,
          updatedAt: timestamp,
          status: 'draft' as const,
        },
      ],
    };
    const naiveSize = RESUME_WORKSPACE_V1_KEY.length + JSON.stringify(workspaceWithSnapshot).length;
    const quota = Math.floor(naiveSize * 0.75);
    const storage = new QuotaStorage(quota);

    expect(() => writeResumeWorkspaceV1(storage, workspaceWithSnapshot)).not.toThrow();
    expect(readResumeWorkspaceV1(storage)).toEqual(workspaceWithSnapshot);
  });

  it('creates a tailored version under quota while legacy data retains the same large photo', () => {
    const photoUrl = `data:image/png;base64,${'C'.repeat(200_000)}`;
    const resumeData = {
      ...INITIAL_DATA,
      personal: {
        ...INITIAL_DATA.personal,
        photoUrl,
      },
    };
    const storage = new QuotaStorage(500_000);
    const workspace = saveMasterResumeData(storage, resumeData, timestamp);
    const tailoredVersion = {
      id: 'tailored_legacy_photo_1',
      masterResumeId: workspace.masterResume.id,
      resumeSnapshot: workspace.masterResume,
      patches: [],
      createdAt: timestamp,
      updatedAt: timestamp,
      status: 'draft' as const,
    };

    const savedWorkspace = saveTailoredResumeVersion(storage, tailoredVersion, timestamp);

    expect(savedWorkspace.masterResume).toEqual(workspace.masterResume);
    expect(savedWorkspace.tailoredVersions).toHaveLength(1);
    expect(readLegacyResumeData(storage)?.personal.photoUrl).toBe(photoUrl);
    expect(readResumeWorkspaceV1(storage)?.tailoredVersions[0].resumeSnapshot.basics.photoUrl).toBe(photoUrl);
  });

  it('reports quota errors without replacing the previously stored workspace', () => {
    const storage = new QuotaStorage(1_000_000);
    const workspace = legacyResumeDataToWorkspace(INITIAL_DATA, timestamp);
    writeResumeWorkspaceV1(storage, workspace);
    const before = storage.getItem(RESUME_WORKSPACE_V1_KEY);
    storage.setQuota(before?.length ?? 0);

    const oversizedWorkspace = {
      ...workspace,
      masterResume: {
        ...workspace.masterResume,
        summary: 'x'.repeat(100_000),
      },
    };

    expect(() => writeResumeWorkspaceV1(storage, oversizedWorkspace)).toThrow(ResumeStorageQuotaError);
    expect(storage.getItem(RESUME_WORKSPACE_V1_KEY)).toBe(before);
  });

  it('rejects tailored versions for a different Master Resume', () => {
    const storage = new MemoryStorage();
    const workspace = saveMasterResumeData(storage, INITIAL_DATA, timestamp);
    const tailoredVersion = {
      id: 'tailored_wrong',
      masterResumeId: 'master_other',
      resumeSnapshot: {
        ...workspace.masterResume,
        id: 'master_other',
      },
      patches: [],
      createdAt: timestamp,
      updatedAt: timestamp,
      status: 'draft' as const,
    };

    expect(() => saveTailoredResumeVersion(storage, tailoredVersion, timestamp)).toThrow();
  });
});
