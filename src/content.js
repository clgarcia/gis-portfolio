import { sectionFields, SECTION_LIMIT, NOTE_TEXT_LIMIT } from './notes.js';
export const fields = {
  profile: { name: ['Full name', 70], shortName: ['Monogram', 4], role: ['Role / specialty', 100], headline: ['Headline (a line break is allowed)', 100], intro: ['Home introduction', 200], about: ['Professional bio', 600], personal: ['Personal bio', 400], email: ['Contact email (optional)', 120], linkedin: ['LinkedIn URL (HTTPS, optional)', 350], github: ['GitHub URL (HTTPS, optional)', 350], portrait: ['Portrait path (images/filename.jpg)', 180], skills: ['Skills, separated by commas', 400] },
  projects: { id: ['Unique ID (lowercase words-and-dashes)', 60], title: ['Project title', 85], category: ['Category', 35], summary: ['One-line summary', 180], impact: ['Result highlight', 80], image: ['Image path (images/filename.jpg)', 180], imageAlt: ['Image description', 220], goal: ['Goal', 240], contribution: ['What I built', 300], result: ['Result', 350], lesson: ['Lesson learned', 300], tools: ['Tools, separated by commas', 180], link: ['Project / source URL (HTTPS, optional)', 350], featured: ['Feature first', 'boolean'], published: ['Publish this project', 'boolean'] },
  events: { id: ['Unique ID', 60], year: ['Year or range (e.g. 2017, 2017-2021, or 2017-Present)', 12], title: ['Event title', 85], subtitle: ['Role / short context', 140], body: ['Event description', 450], published: ['Publish this event', 'boolean'] },
  posts: { id: ['Unique ID', 60], title: ['Post title', 100], category: ['Topic', 35], date: ['Publication date (YYYY-MM-DD, optional)', 10], excerpt: ['Short preview', 240], body: ['Post body (plain text; blank lines separate paragraphs)', 12000], image: ['Optional image path', 180], published: ['Publish this post', 'boolean'], sections: ['Text & screenshots', 'sections'] }
};
export function safeLink(value) {
  if (!value) return '';
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch { return ''; }
}
export function safeImage(value) {
  return typeof value === 'string' && /^images\/[A-Za-z0-9][A-Za-z0-9_-]*\.(png|jpe?g|webp|svg)$/i.test(value) ? value : '';
}
export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T12:00:00Z`); return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === value;
}
export function validateSections(sections, label = 'Note', published = false) {
  const errors = [];
  if (!Array.isArray(sections) || sections.length > SECTION_LIMIT) return [`${label}: use at most ${SECTION_LIMIT} content sections.`];
  const ids = new Set(); let total = 0;
  sections.forEach((section, index) => {
    const prefix = `${label}, section ${index + 1}`;
    if (!section || typeof section !== 'object' || Array.isArray(section) || typeof section.type !== 'string' || !Object.hasOwn(sectionFields, section.type)) { errors.push(`${prefix}: invalid section type.`); return; }
    const schema = sectionFields[section.type];
    for (const key of Object.keys(section)) if (!Object.hasOwn(schema,key)) errors.push(`${prefix}: unknown field ${key}.`);
    for (const [key,limit] of Object.entries(schema)) if (typeof section[key] !== 'string' || section[key].length > limit) errors.push(`${prefix}: ${key} must be text of at most ${limit} characters.`);
    if (typeof section.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(section.id) || ids.has(section.id)) errors.push(`${prefix}: use a unique section ID.`);
    ids.add(section.id);
    if (section.type === 'image') {
      if (section.image && !safeImage(section.image)) errors.push(`${prefix}: screenshot must be a local image path.`);
      if (published && !section.image) errors.push(`${prefix}: add an image or remove this empty screenshot before publishing.`);
      if (published && (typeof section.alt !== 'string' || !section.alt.trim())) errors.push(`${prefix}: describe the screenshot for accessibility.`);
    } else {
      if (typeof section.text === 'string') total += section.text.length;
      if (published && (typeof section.text !== 'string' || !section.text.trim())) errors.push(`${prefix}: add text or remove this empty section before publishing.`);
    }
  });
  if (total > NOTE_TEXT_LIMIT) errors.push(`${label}: note text exceeds ${NOTE_TEXT_LIMIT} characters.`);
  if (published && sections.length === 0) errors.push(`${label}: add a content section before publishing.`);
  return errors;
}
export function validateContent(value) {
  const errors = [];
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ['Content must be an object.'];
  for (const key of Object.keys(value)) if (!['version', ...Object.keys(fields)].includes(key)) errors.push(`Unknown content field: ${key}`);
  if (value.version !== 1) errors.push('Content version must be 1.');
  for (const group of Object.keys(fields)) {
    const items = group === 'profile' ? [value.profile] : value[group];
    if (!Array.isArray(items) || items.length > 150) { errors.push(`${group}: expected at most 150 entries.`); continue; }
    const ids = new Set();
    items.forEach((item, index) => {
      const label = `${group} ${index + 1}`;
      if (!item || typeof item !== 'object' || Array.isArray(item)) { errors.push(`${label}: invalid entry.`); return; }
      for (const key of Object.keys(item)) if (!Object.hasOwn(fields[group],key)) errors.push(`${label}: unknown field ${key}.`);
      for (const [key, [, limit]] of Object.entries(fields[group])) {
        const field = item[key];
        if (limit === 'sections') {
          if (field !== undefined) errors.push(...validateSections(field, label, item.published));
        } else if (limit === 'boolean') { if (typeof field !== 'boolean') errors.push(`${label}: ${key} must be true or false.`); }
        else if (typeof field !== 'string' || field.length > limit) errors.push(`${label}: ${key} must be text, at most ${limit} characters.`);
      }
      if (group !== 'profile') {
        if (typeof item.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id) || ids.has(item.id)) errors.push(`${label}: use a unique lowercase ID with dashes.`);
        ids.add(item.id);
        if (typeof item.title !== 'string' || !item.title.trim()) errors.push(`${label}: a title is required.`);
      } else if (typeof item.name !== 'string' || !item.name.trim()) errors.push('Profile: a name is required.');
      for (const key of ['image', 'portrait']) if (item[key] && !safeImage(item[key])) errors.push(`${label}: ${key} must be a local images/filename path.`);
      for (const key of ['link', 'linkedin', 'github']) if (item[key] && !safeLink(item[key])) errors.push(`${label}: ${key} must be an HTTPS URL without credentials.`);
      if (item.email && !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(item.email)) errors.push('Profile: invalid email address.');
      if (item.year && !validTimelineYear(item.year)) {
        errors.push(
          `${label}: enter a year or range, such as 2017, 2017-2021, or 2017-Present. Years must be 1900–2200, with the ending year at or after the starting year.`
        );
      }
      if (item.date && !validDate(item.date)) errors.push(`${label}: date must be a real YYYY-MM-DD date.`);
    });
  }
  return errors;
function validTimelineYear(value) {
  if (!value) return true;

  // Accept a single year, two years separated by a dash, or a year followed by "Present".
  const match = /^(\d{4})(?:[-–](?:(\d{4})|Present))?$/.exec(value);
  if (!match) return false;

  const start = Number(match[1]);
  if (match[2] === undefined) return start >= 1900 && start <= 2200;

  const end = Number(match[2]);
  return start >= 1900 && end <= 2200 && end >= start;
}
}
export function publicContent(value) {
  const pick = (group, item) => Object.fromEntries(Object.keys(fields[group]).map(key => [key, item[key]]));
  return { version: 1, profile: pick('profile', value.profile), ...Object.fromEntries(['projects','events','posts'].map(group => [group, value[group].filter(x => x.published).map(item => pick(group,item))])) };
}
export const asset = path => `${import.meta.env?.BASE_URL ?? './'}${safeImage(path)}`;
