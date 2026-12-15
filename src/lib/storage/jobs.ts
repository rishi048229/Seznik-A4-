import AsyncStorage from '@react-native-async-storage/async-storage';

import type { PrintJob } from '@/lib/printer/types';

const KEY = 'a4.print.jobs';
const MAX = 50;

export async function saveJob(job: PrintJob) {
  const jobs = await loadJobs();
  const next = [job, ...jobs.filter((item) => item.id !== job.id)].slice(0, MAX);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
}

export async function loadJobs(): Promise<PrintJob[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as PrintJob[];
  } catch {
    return [];
  }
}
