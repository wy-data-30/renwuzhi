import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { CATEGORIES } from './utils/categories';

const biographies = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/biographies' }),
  schema: z.object({
    /** 中文名 */
    name: z.string().min(1, '中文名不能为空'),
    /** 英文名/常用别名（如 Steve Jobs、CZ） */
    enName: z.string().min(1, '英文名或常用别名不能为空'),
    /** 拼音全拼与首字母（用于快速检索，如 "zhangyiming zym"） */
    pinyin: z.string().min(1, '拼音检索字段不能为空'),
    /** 生卒年份（如 "1955 - 2011" 或 "1961 - 至今"） */
    lifespan: z.string().min(1, '生卒年份不能为空'),
    /** 国籍/活跃地区 */
    nationality: z.string().min(1, '国籍或活跃地区不能为空'),
    /** 所属领域（8大枚举分类） */
    category: z.enum(CATEGORIES),
    /** 3-5个核心标签 */
    tags: z
      .array(z.string().min(1))
      .min(3, '至少提供 3 个核心标签')
      .max(5, '核心标签不超过 5 个'),
    /** 代表机构、身份或核心头衔数组（含具体职务与时间段） */
    affiliations: z
      .array(
        z.object({
          organization: z.string().min(1, '机构名称不能为空'),
          role: z.string().min(1, '具体职务/头衔不能为空'),
          period: z.string().min(1, '任职时间段不能为空'),
        })
      )
      .min(1, '至少提供一项代表机构与头衔'),
    /** 25字以内的历史定位 */
    oneLiner: z
      .string()
      .min(1, '一句话历史定位不能为空')
      .max(25, '一句话历史定位需控制在 25 字以内'),
    /** 可选的本地头像路径（拒绝易失效外部网图链接） */
    avatar: z
      .string()
      .refine((val) => !/^https?:\/\//i.test(val), {
        message: '请使用本地静态图片路径（如 /avatars/name.webp），禁止使用外部网图链接',
      })
      .optional(),
    /** 关键关联人物数组（若站内已收录将自动生成内部跳转链接） */
    relations: z
      .array(
        z.object({
          name: z.string().min(1),
          relation: z.string().min(1),
        })
      )
      .min(1, '至少提供一位关联人物'),
    /** 关键大事记节点数组 */
    timeline: z
      .array(
        z.object({
          year: z.string().min(1),
          event: z.string().min(1),
        })
      )
      .min(1, '至少提供一条时间轴节点'),
    /** 参考来源数组 */
    sources: z
      .array(
        z.object({
          title: z.string().min(1),
          url: z.string().url('参考来源 URL 格式不合法'),
        })
      )
      .min(1, '至少提供一项权威参考来源'),
  }),
});

export const collections = {
  biographies,
};
