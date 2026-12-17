/**
 * Portfolio projects.
 *
 * No project entries are shipped because the original website did not contain
 * verifiable project links, screenshots, or descriptions. Add genuine projects
 * here — the gallery, filters, details modal, and conditional Drive / Telegram
 * / live links are already implemented.
 *
 * Only add URLs you actually own or are authorized to publish. Buttons are
 * rendered only when a valid URL is present:
 *
 * {
 *   id: 'unique-slug',
 *   nameAr: 'اسم المشروع',
 *   nameEn: 'Project name',
 *   categoryAr: 'تطوير ويب',
 *   categoryEn: 'Web development',
 *   descriptionAr: 'وصف حقيقي للمشروع…',
 *   descriptionEn: 'A genuine description…',
 *   technologies: ['React', 'Python'],
 *   screenshots: [
 *     { src: '/assets/images/projects/my-project.webp', altAr: '…', altEn: '…', width: 1440, height: 900 }
 *   ],
 *   driveUrl: 'https://drive.google.com/…',      // optional, genuine only
 *   telegramPostUrl: 'https://t.me/techhandservices/…', // optional, genuine only
 *   liveUrl: 'https://example.com',              // optional, genuine only
 *   service: 'frontend'                          // optional request form preset
 * }
 */
export const PROJECTS = [];

export function getProjectCategories(projects = PROJECTS) {
  const seen = new Map();
  for (const project of projects) {
    if (!project?.categoryAr && !project?.categoryEn) continue;
    const key = project.categoryAr || project.categoryEn;
    if (!seen.has(key)) {
      seen.set(key, {
        key,
        ar: project.categoryAr || project.categoryEn,
        en: project.categoryEn || project.categoryAr,
      });
    }
  }
  return [...seen.values()];
}
