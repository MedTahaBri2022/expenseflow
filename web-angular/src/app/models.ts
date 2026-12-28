export type ClaimStatus = 'DRAFT' | 'SUBMITTED' | 'PENDING_FINANCE' | 'APPROVED' | 'REJECTED' | 'PAID';
export type ClaimAction = 'SUBMIT' | 'APPROVE' | 'REJECT' | 'REOPEN' | 'PAY';

export const STATUSES: ClaimStatus[] = ['DRAFT', 'SUBMITTED', 'PENDING_FINANCE', 'APPROVED', 'REJECTED', 'PAID'];

export interface User {
  fullName: string;
  role: string;
}

export interface Claim {
  id: number;
  title: string;
  owner: { fullName: string };
  status: ClaimStatus;
  total: number;
}

export interface ClaimDetail extends Claim {
  currency: string;
  version: number;
  items: { id: number; spentOn: string; category: string; amount: number; description: string }[];
  allowedActions: ClaimAction[];
}

export interface Page {
  content: Claim[];
  page: number;
  totalElements: number;
  totalPages: number;
}
