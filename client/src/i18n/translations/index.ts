import type { TranslationTable } from '../languages';
import { common } from './common';
import { publicPages } from './public';
import { account } from './account';
import { submit } from './submit';
import { detail } from './detail';
import { smart } from './smart';

/** All UI strings, merged. Each page group keeps its own file to avoid key clashes. */
export const translations: TranslationTable = {
  ...common,
  ...publicPages,
  ...account,
  ...submit,
  ...detail,
  ...smart,
};
