import { clsx } from 'clsx';

export const cn = (...values: Array<string | false | null | undefined>): string => clsx(values);
