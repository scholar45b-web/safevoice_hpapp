import type { CaseStatus } from '@/db/types';

/** Hope Place's case outcomes first, then the working statuses used while a case is open. */
export const CASE_STATUSES: CaseStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'ONE_OFF', 'CLOSED', 'ACTIVE', 'REVIEW_DUE', 'INACTIVE'];

export const CASE_STATUS_LABEL: Record<CaseStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  ONE_OFF: 'One-off',
  CLOSED: 'Closed',
  ACTIVE: 'Active',
  REVIEW_DUE: 'Review due',
  INACTIVE: 'Inactive',
};

/** Statuses after which a case usually leaves the everyday list. Archiving stays a separate, explicit step. */
export const suggestsArchive = (s: CaseStatus): boolean => s === 'REJECTED' || s === 'CLOSED' || s === 'ONE_OFF';
