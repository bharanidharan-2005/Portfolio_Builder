import { SECTION_ORDER_WEIGHTS } from './constants.js';

export const EXPLICIT_ENTRY_TYPES = new Set(['experience', 'project']);
const PLACEHOLDER_COMPANIES = new Set(['', 'company', 'n/a', 'na', 'none', '-']);

export function normalizeProjectUrls(project) {
  if (!project || typeof project !== 'object') return project;
  let projectUrl = String(project.projectUrl || project.liveUrl || project.demo_link || '').trim();
  let githubUrl = String(project.githubUrl || project.repoUrl || project.repo_url || '').trim();

  if (/github\.com|gitlab\.com|\.git$/i.test(projectUrl) && !githubUrl) {
    githubUrl = projectUrl;
    projectUrl = '';
  }

  return {
    ...project,
    projectUrl,
    githubUrl,
  };
}

/**
 * Checks if a historical work experience entry looks ambiguous (missing/placeholder company)
 * without altering, moving, or deleting the entry.
 */
export function isAmbiguousExperienceItem(item) {
  if (!item || typeof item !== 'object') return false;
  if (item.verifiedType && EXPLICIT_ENTRY_TYPES.has(item.verifiedType)) return false;
  if (item.entryType && EXPLICIT_ENTRY_TYPES.has(item.entryType)) return false;
  const company = String(item.company || '').trim().toLowerCase();
  return PLACEHOLDER_COMPANIES.has(company);
}

export function getAmbiguousExperienceIndices(items) {
  if (!Array.isArray(items)) return [];
  const indices = [];
  items.forEach((item, index) => {
    if (isAmbiguousExperienceItem(item)) {
      indices.push(index);
    }
  });
  return indices;
}

/**
 * Explicit manual conversion when the user chooses to move a misclassified/ambiguous
 * experience entry into Projects, preserving description, metadata, and URLs.
 */
export function convertExperienceItemToProject(item) {
  if (!item || typeof item !== 'object') return null;
  const normalizedUrls = normalizeProjectUrls(item);
  return {
    title: String(item.title || '').trim() || 'Untitled Project',
    desc: String(item.description || item.desc || '').trim(),
    tags: Array.isArray(item.tags) ? item.tags : [],
    projectUrl: normalizedUrls.projectUrl || '',
    githubUrl: normalizedUrls.githubUrl || '',
    entryType: 'project',
    ...(item.dates ? { dates: item.dates } : {}),
    ...(item.company ? { company: item.company } : {}),
  };
}

/**
 * Validates, preserves, and canonically orders portfolio sections.
 * Never silently reclassifies or drops work experience entries based on keywords.
 */
export function sanitizeAndSortSections(rawSections, weights = SECTION_ORDER_WEIGHTS) {
  if (!Array.isArray(rawSections)) return [];

  const processed = rawSections
    .filter((sec) => sec && typeof sec === 'object')
    .map((sec) => {
      const content = sec.content_data && typeof sec.content_data === 'object' ? sec.content_data : {};

      if (sec.section_type === 'projects_grid' && Array.isArray(content.projects)) {
        return {
          ...sec,
          content_data: {
            ...content,
            projects: content.projects.map((proj) => normalizeProjectUrls(proj)),
          },
        };
      }

      if (sec.section_type === 'experience' && Array.isArray(content.items)) {
        return {
          ...sec,
          content_data: {
            ...content,
            items: content.items.map((item) => {
              if (!item || typeof item !== 'object') return item;
              if (item.entryType && !EXPLICIT_ENTRY_TYPES.has(item.entryType)) {
                const rest = { ...item };
                delete rest.entryType;
                return rest;
              }
              return item;
            }),
          },
        };
      }

      return { ...sec, content_data: content };
    });

  return [...processed].sort((a, b) => {
    const ordA = typeof a.order === 'number' ? a.order : (weights[a.section_type] ?? 100);
    const ordB = typeof b.order === 'number' ? b.order : (weights[b.section_type] ?? 100);
    if (ordA !== ordB) return ordA - ordB;
    return (Number(a.id) || 0) - (Number(b.id) || 0);
  });
}
