export type SyncAction = 'completed_question' | 'completed_assessment' | 'viewed_ppt';

export interface OfflineSyncEntry {
  id: string;
  studentId: string;
  deviceId: string;
  action: SyncAction;
  payload: unknown;
  synced: boolean;
  createdAt: Date;
}

export interface SyncPushRequest {
  deviceId: string;
  entries: Omit<OfflineSyncEntry, 'id' | 'synced' | 'createdAt'>[];
}

export interface SyncPullResponse {
  questions: { updated: string[]; deleted: string[] };
  ppts: { updated: string[]; deleted: string[] };
  examPapers: { updated: string[]; deleted: string[] };
  since: string;
}
