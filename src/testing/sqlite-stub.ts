export class DatabaseSync {
  constructor(_filename?: string) {}
  exec(_sql: string) {}
  prepare(_sql: string) {
    return {
      run: (..._args: any[]) => ({ changes: 0, lastInsertRowid: 0 }),
      get: (..._args: any[]) => undefined,
      all: (..._args: any[]) => [],
    };
  }
  close() {}
}
