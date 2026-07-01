import { HttpException, HttpStatus } from '@nestjs/common';
import { UseCaseError } from '../../../domain/errors/use-case-error.js';

export async function mapUseCaseError<T>(operation: () => Promise<T> | T): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof UseCaseError) {
      const status =
        error.reason === 'service_unavailable'
          ? HttpStatus.SERVICE_UNAVAILABLE
          : HttpStatus.NOT_FOUND;
      throw new HttpException(error.message, status);
    }
    throw error;
  }
}
