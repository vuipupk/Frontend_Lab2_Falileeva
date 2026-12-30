export type ApiErrorCode = 'network' | 'http' | 'format' | 'aborted';

export class ApiError extends Error {
  code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}