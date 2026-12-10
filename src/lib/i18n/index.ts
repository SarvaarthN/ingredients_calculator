import { de } from "./de";
import { en, type Messages } from "./en";
import type { Locale } from "./config";

export type { Messages, ErrorCode } from "./en";
export * from "./config";

export const MESSAGES: Record<Locale, Messages> = { en, de };
