abstract class ApiError extends Error {
  public readonly httpStatus: number;

  constructor(message: string, httpStatus: number) {
    super(message);
    this.name = this.constructor.name;
    this.httpStatus = httpStatus;
  }
}

export class UnauthenticatedException extends ApiError {
  constructor(message: string = 'Unauthenticated') {
    super(message, 401);
  }
}
