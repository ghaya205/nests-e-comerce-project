import { ConflictException } from '@nestjs/common';

/** Traduit les erreurs MySQL d'integrite (doublon, FK RESTRICT) en 409. */
export function rethrowDbError(err: unknown, message: string): never {
  const code = (err as { code?: string })?.code;
  if (
    code === 'ER_DUP_ENTRY' ||
    code === 'ER_ROW_IS_REFERENCED_2' ||
    code === 'ER_ROW_IS_REFERENCED'
  ) {
    throw new ConflictException(message);
  }
  throw err;
}
