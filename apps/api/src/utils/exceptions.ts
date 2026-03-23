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

export class ForbiddenException extends ApiError {
  constructor(message: string = 'Forbidden') {
    super(message, 403);
  }
}

export class NotFoundException extends ApiError {
  constructor(message: string = 'Not found') {
    super(message, 404);
  }
}

export class ConflictException extends ApiError {
  constructor(message: string = 'Conflict') {
    super(message, 409);
  }
}
