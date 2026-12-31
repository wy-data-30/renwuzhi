export const CATEGORIES = [
  '商业与科技',
  '金融投资',
  '工业与消费',
  '加密与Web3',
  '政治与历史',
  '科学与思想',
  '体育与竞技',
  '文化与艺术',
] as const;

export type Category = (typeof CATEGORIES)[number];
