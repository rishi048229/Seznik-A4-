import { TOOL_COUNT, TOOL_SECTIONS } from '~/tools';

/** The public pages are about A4 printing, so the label tool is left out there (it is still in the Studio). */
export const SITE_TOOL_SECTIONS = TOOL_SECTIONS.map((section) => ({ ...section, tools: section.tools.filter((tool) => tool.path !== '/labels') }));

export const SITE_TOOL_COUNT = TOOL_COUNT - 1;
