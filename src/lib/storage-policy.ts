import { promises as fs } from 'node:fs';
import path from 'node:path';
import { resultPath } from './storage';

/**
 * Default soft limit for the on-disk results directory. Configurable via
 * STORAGE_LIMIT_GB (e.g. STORAGE_LIMIT_GB=10).
 */
const RAW_LIMIT = process.env.STORAGE_LIMIT_GB ? Number(process.env.STORAGE_LIMIT_GB) : 5;
export const STORAGE_LIMIT_BYTES = Math.max(0.1, Number.isFinite(RAW_LIMIT) ? RAW_LIMIT : 5) * 1024 ** 3;
export const STORAGE_LIMIT_GB = STORAGE_LIMIT_BYTES / 1024 ** 3;

export type DeletionCandidate = {
  id: string;
  name: string;
  outputFile: string;
  outputSize: number;
  finishedAt: number;
};
