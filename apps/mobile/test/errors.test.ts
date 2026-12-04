import { ApiError } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorMessage, messageParts } from '../src/lib/errors';

describe('errorMessage', () => {
  it('says the server had a problem for an ApiError', () => {
    expect(errorMessage(new ApiError(500, 'INTERNAL', 'boom'))).toBe(
      'The server had a problem. Try again in a moment.',
    );
  });

  // The server answered, but with a body the contract rejects (drift) or that isn't JSON (a proxy page).
  it.each([
    ['a ZodError', z.number().safeParse('x').error],
    ['a SyntaxError', new SyntaxError('Unexpected token <')],
  ])('says the server had a problem for %s', (_kind, error) => {
    expect(errorMessage(error)).toBe('The server had a problem. Try again in a moment.');
  });

  it.each([new TypeError('Failed to fetch'), new Error('x'), 'weird'])(
    "says it can't reach the server for %s",
    (error) => {
      expect(errorMessage(error)).toBe(
        'Can’t reach the server. Check your connection and try again.',
      );
    },
  );
});

describe('messageParts', () => {
  it('makes the first sentence the heading and the rest the line under it', () => {
    expect(messageParts('Can’t reach the server. Check your connection and try again.')).toEqual({
      title: 'Can’t reach the server',
      text: 'Check your connection and try again.',
    });
  });

  it.each([
    ['No such player.', 'No such player'],
    ['Something went wrong', 'Something went wrong'],
  ])('gives a one-sentence message only a heading: %s', (message, title) => {
    expect(messageParts(message)).toEqual({ title });
  });
});
