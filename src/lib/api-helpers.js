import { NextResponse } from 'next/server';
import { parsePositiveIntId } from './validation.js';

/**
 * Safely parses a JSON request body, returning a 400 response if malformed.
 */
export async function parseJsonBody(request) {
  try {
    const data = await request.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return {
        data: null,
        errorResponse: NextResponse.json(
          { error: 'Request body must be a JSON object.' },
          { status: 400 }
        ),
      };
    }
    return { data, errorResponse: null };
  } catch {
    return {
      data: null,
      errorResponse: NextResponse.json(
        { error: 'Invalid or malformed JSON request body.' },
        { status: 400 }
      ),
    };
  }
}

/**
 * Validates a route parameter as a positive integer ID.
 */
export function parseIdParam(rawId, label = 'ID') {
  const id = parsePositiveIntId(rawId);
  if (!id) {
    return {
      id: null,
      errorResponse: NextResponse.json(
        { error: `Invalid ${label}. Expected a positive integer.` },
        { status: 400 }
      ),
    };
  }
  return { id, errorResponse: null };
}

/**
 * Returns a safe 500 error response without exposing internal details.
 */
export function serverErrorResponse(contextLabel, error) {
  console.error(`[SkillNest API Error] ${contextLabel}:`, error);
  return NextResponse.json(
    { error: 'An unexpected server error occurred. Please try again.' },
    { status: 500 }
  );
}
