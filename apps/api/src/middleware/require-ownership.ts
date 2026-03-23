import { ForbiddenException } from '../utils/exceptions.js';

export function assertOwnership(
  userId: string,
  resourceUserId: string,
): void {
  if (userId !== resourceUserId) {
    throw new ForbiddenException('You do not own this resource');
  }
}
