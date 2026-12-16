import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const file = () => resolve(process.cwd(), 'data', 'points.json');

export function readPoints() {
  // ملف تالف يرمي خطأ بدل أن تضيع النقاط بالكتابة فوقه
  return existsSync(file()) ? JSON.parse(readFileSync(file(), 'utf8')) : {};
}

export function addPoints(jid, user, amount) {
  const all = readPoints();
  all[jid] ??= {};
  all[jid][user] = (all[jid][user] ?? 0) + amount;
  mkdirSync(resolve(process.cwd(), 'data'), { recursive: true });
  writeFileSync(file(), JSON.stringify(all, null, 2));
  return all[jid][user];
}

// توحيد الحروف العربية لمقارنة الإجابات
export const normalize = (s) => s.toLowerCase()
  .replace(/[\u064B-\u065F\u0640\s]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

export const pick = (list) => list[Math.floor(Math.random() * list.length)];
