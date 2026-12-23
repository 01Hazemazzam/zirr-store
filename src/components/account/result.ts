/** What every account action answers. Keys are looked up in the account dictionary. */
export type FormResult =
  | { ok: true; to?: string; message?: string }
  | { ok: false; error: string; fields?: Record<string, string> };
export type FormValues = Record<string, string>;
export type FormAction = (values: FormValues) => Promise<FormResult>;
