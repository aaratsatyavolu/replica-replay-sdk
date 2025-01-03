import { Template } from '../types/template';

const STORAGE_KEY = 'watermark_templates';

export function saveTemplate(template: Template): void {
  const templates = getTemplates();
  const existingIndex = templates.findIndex(t => t.id === template.id);
  
  if (existingIndex >= 0) {
    templates[existingIndex] = template;
  } else {
    templates.push(template);
  }
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function getTemplates(): Template[] {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

export function getTemplate(id: string): Template | null {
  const templates = getTemplates();
  return templates.find(t => t.id === id) || null;
}

export function deleteTemplate(id: string): void {
  const templates = getTemplates();
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(templates.filter(t => t.id !== id))
  );
}