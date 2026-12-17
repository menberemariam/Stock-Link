import { NextResponse } from 'next/server'
import { z } from 'zod'
import { logger } from './logger'

export interface ApiErrorDetail {
  field: string
  message: string
}

const STATUS_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'VALIDATION_ERROR',
  429: 'RATE_LIMITED',
  500: 'INTERNAL_ERROR',
  503: 'SERVICE_UNAVAILABLE',
}

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400,
    public code: string = STATUS_CODES[statusCode] ?? 'BAD_REQUEST',
    public details?: ApiErrorDetail[]
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export function errorResponse(
  message: string,
  status = 400,
  code = STATUS_CODES[status] ?? 'BAD_REQUEST',
  details?: ApiErrorDetail[],
  headers?: HeadersInit,
  data: unknown = null
) {
  return NextResponse.json(
    {
      success: false,
      message,
      error: { code, ...(details?.length ? { details } : {}) },
      data,
      meta: null,
    },
    { status, headers }
  )
}

function validationDetails(error: z.ZodError): ApiErrorDetail[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }))
}

function mongoErrorCode(error: unknown): number | string | undefined {
  if (!error || typeof error !== 'object') return undefined
  const code = 'code' in error ? (error as any).code : undefined
  return code
}

export function handleApiError(error: unknown, headers?: HeadersInit) {
  if (error instanceof ApiError) {
    return errorResponse(error.message, error.statusCode, error.code, error.details, headers)
  }

  if (error instanceof z.ZodError) {
    return errorResponse(
      'Request validation failed',
      422,
      'VALIDATION_ERROR',
      validationDetails(error),
      headers
    )
  }

  const code = mongoErrorCode(error)
  if (code === 11000) {
    return errorResponse('A resource with these details already exists', 409, 'CONFLICT', undefined, headers)
  }

  logger.error('Unhandled API error', {
    errorName: error instanceof Error ? error.name : 'UnknownError',
  })
  return errorResponse('An unexpected error occurred', 500, 'INTERNAL_ERROR', undefined, headers)
}
