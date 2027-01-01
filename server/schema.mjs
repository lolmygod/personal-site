import { z } from 'zod';

/** 文本字段：去首尾空白 + 长度上限。 */
const text = (max) => z.string().trim().max(max, `最多 ${max} 个字`);
const optionalText = (max) => text(max).default('');

/** 外链只允许 http(s)、mailto 或以 / ./ ../ 开头的站内路径（与前端 safeHref 一致，并挡掉 //host）。 */
export function isSafeLink(raw) {
  const v = String(raw == null ? '' : raw).trim();
  if (!v) return true;
  if (/\s/.test(v)) return false;
  if (/^https?:\/\/\S+$/i.test(v)) return true;
  if (/^mailto:\S+$/i.test(v)) return true;
  if (/^\.{1,2}\/\S*$/.test(v)) return true;
  if (/^\/(?!\/)\S*$/.test(v)) return true;
  return false;
}

/** 作品截图：只允许 http(s) 或站内相对路径（如 images/1.png），挡掉 javascript: / data: / //host。 */
export function isSafeImage(raw) {
  const v = String(raw == null ? '' : raw).trim();
  if (!v) return true;
  if (/\s/.test(v)) return false;
  if (/^https?:\/\/\S+$/i.test(v)) return true;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return false;
  if (v.startsWith('//')) return false;
  return true;
}

const linkSchema = z.object({
  label: optionalText(30),
  url: optionalText(500).refine((v) => v === '' || isSafeLink(v), '只支持 http(s)、mailto 或以 / ./ 开头的站内路径'),
});

const statSchema = z.object({
  value: optionalText(12),
  suffix: optionalText(8),
  label: optionalText(40),
});

const workSchema = z.object({
  year: optionalText(10),
  title: optionalText(80),
  summary: optionalText(200),
  tag: optionalText(30),
  metric: optionalText(40),
  link: optionalText(500).refine((v) => v === '' || isSafeLink(v), '只支持 http(s)、mailto 或以 / ./ 开头的站内路径'),
  image: optionalText(500).refine((v) => v === '' || isSafeImage(v), '只支持 http(s) 或站内相对路径（如 images/1.png）'),
  detail: optionalText(2000),
});

/** 站点内容白名单：未知字段会被剥掉，任何超长/危险链接直接 400。 */
export const contentSchema = z.object({
  name: optionalText(60),
  monogram: optionalText(2),
  role: optionalText(80),
  statement: optionalText(120),
  highlight: optionalText(40),
  intro: optionalText(300),
  status: optionalText(30),
  now: optionalText(120),
  stats: z.array(statSchema).max(8, '信任指标最多 8 项').default([]),
  about: optionalText(1000),
  skills: z.array(text(30)).max(16, '领域标签最多 16 个').default([]),
  more: z.array(text(300)).max(12, '更多背景最多 12 条').default([]),
  works: z.array(workSchema).max(12, '作品最多 12 个').default([]),
  email: optionalText(120).refine((v) => v === '' || (!/[\s<>"'\\()]/i.test(v) && /^[^\s@]+@[^\s@]+$/.test(v)), '邮箱格式不正确'),
  links: z.array(linkSchema).max(6, '外链最多 6 个').default([]),
  footer: optionalText(160),
  ogImage: optionalText(500),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1, '请输入账号').max(64, '账号过长'),
  password: z.string().min(1, '请输入密码').max(128, '密码过长'),
});

export const passwordSchema = z.object({
  username: z.string().trim().min(1, '请输入账号').max(64, '账号过长'),
  currentPassword: z.string().min(1, '请输入当前密码').max(128, '密码过长'),
  newPassword: z.string().min(1, '请输入新密码').max(128, '新密码过长'),
});

const TOP_LABELS = {
  name: '名字', monogram: '铭牌单字', role: '身份 · 城市', status: '当前状态', statement: '主标题',
  highlight: '强调词', intro: '简介', now: '最近在做', stats: '信任指标', about: '关于正文',
  skills: '领域标签', more: '更多背景', works: '作品', email: '邮箱', links: '外链', footer: '页脚', ogImage: '分享图',
};
const KEY_LABELS = {
  url: '网址', link: '项目网址', image: '截图地址', label: '名称', value: '数值', suffix: '单位',
  title: '标题', summary: '摘要', detail: '详情', tag: '标签', metric: '结果数字', year: '年份',
};

/** 把 zod 的英文路径转成中文可读前缀：works.0.image → 作品 1 截图地址：… */
export function formatIssue(issue) {
  const p = (issue.path || []).map(String);
  if (!p.length) return issue.message;
  let out = TOP_LABELS[p[0]] || p[0];
  for (let i = 1; i < p.length; i++) {
    out += /^\d+$/.test(p[i]) ? ' ' + (Number(p[i]) + 1) : ' ' + (KEY_LABELS[p[i]] || p[i]);
  }
  return out + '：' + issue.message;
}
