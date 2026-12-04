import type { PlannerTemplate } from '../types';
import { weddingTemplate } from './wedding';
import { housewarmingTemplate } from './housewarming';
import { blankTemplate } from './blank';

/**
 * Template registry. To add a new planner type (sinh nhật, du lịch, đầy tháng…):
 * create a file exporting a PlannerTemplate and add it to this list.
 */
export const TEMPLATES: PlannerTemplate[] = [weddingTemplate, housewarmingTemplate, blankTemplate];

export const DEFAULT_TEMPLATE_ID = weddingTemplate.id;

export function getTemplate(id: string): PlannerTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? blankTemplate;
}
