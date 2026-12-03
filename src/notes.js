export const SECTION_LIMIT = 80;
export const TEXT_LIMIT = 20000;
export const NOTE_TEXT_LIMIT = 250000;
export const sectionFields = {
  text: { id: 80, type: 10, heading: 120, text: TEXT_LIMIT },
  image: { id: 80, type: 10, image: 180, alt: 220, caption: 400 }
};
export function noteSections(post) {
  if (Array.isArray(post.sections)) return post.sections;
  const paragraphs = (post.body || '').split(/\n\s*\n/).filter(p => p.trim());
  const sections = [];
  if (paragraphs.length) sections.push({ id:'legacy-intro', type:'text', heading:'', text:paragraphs.shift() });
  if (post.image) sections.push({ id:'legacy-image', type:'image', image:post.image, alt:post.title, caption:'' });
  if (paragraphs.length) sections.push({ id:'legacy-body', type:'text', heading:'', text:paragraphs.join('\n\n') });
  return sections;
}
export function migrateNotes(content) {
  return { ...content, posts: content.posts.map(post => ({ ...post, sections:noteSections(post), body:'', image:'' })) };
}
export function noteReadTime(post) {
  const words = noteSections(post).filter(s => s.type === 'text').map(s => `${s.heading} ${s.text}`).join(' ').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1,Math.ceil(words/200));
}
