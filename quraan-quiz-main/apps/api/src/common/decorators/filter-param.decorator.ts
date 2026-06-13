import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * @FilterParam() Decorator
 *
 * Custom parameter decorator that extracts and parses filter query parameters
 * from the request URL.
 *
 * WHY THIS EXISTS:
 * NestJS's ValidationPipe with `forbidNonWhitelisted: true` rejects unknown
 * properties. Dynamic filters like `filters[createdAt][0]=2025-10-01` would
 * be rejected because the DTO doesn't (and shouldn't) define every possible
 * filter field. This decorator extracts filters BEFORE validation runs.
 *
 * SUPPORTED FORMATS:
 *
 * 1. Bracket notation (recommended for frontend forms):
 *    ?filters[status]=active&filters[createdAt][0]=2025-10-01&filters[createdAt][1]=2025-11-01
 *    → { status: 'active', createdAt: ['2025-10-01', '2025-11-01'] }
 *
 * 2. JSON string (for programmatic API consumers):
 *    ?filters={"status":"active","createdAt":["2025-10-01","2025-11-01"]}
 *    → { status: 'active', createdAt: ['2025-10-01', '2025-11-01'] }
 *
 * USAGE:
 * ```typescript
 * @Get()
 * findAll(
 *   @Query() query: BaseQueryOptionsDto,
 *   @FilterParam() filters?: Record<string, any>,
 * ) {
 *   // `filters` is parsed and ready to use
 *   // `query` is validated by ValidationPipe (filters are excluded)
 *   return this.service.findAll({ ...query, filters });
 * }
 * ```
 *
 * SECURITY NOTE:
 * This decorator only extracts and parses — it does NOT validate filter values.
 * Each module's service should validate that filter keys and values are acceptable
 * for that entity. Never pass filters directly into a MongoDB query without validation.
 */
export const FilterParam = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Record<string, any> | undefined => {
    const request = ctx.switchToHttp().getRequest();
    const query = request.query;

    // Check for bracket notation: filters[key] or filters[key][index]
    const hasBracketFilters = Object.keys(query).some((key) =>
      key.startsWith('filters['),
    );

    if (hasBracketFilters) {
      return parseBracketFilters(query);
    }

    // Check for JSON string format: filters="{...}"
    if (query.filters) {
      if (typeof query.filters === 'string') {
        try {
          return JSON.parse(query.filters);
        } catch {
          return {};
        }
      }
      return query.filters;
    }

    return undefined;
  },
);

/**
 * Parse bracket-notation filter parameters into a structured object.
 *
 * How it works:
 * 1. Scan all query keys for `filters[...]` pattern
 * 2. Extract the filter key name and optional array index
 * 3. Build the result object, handling both scalar and array values
 * 4. Clean up sparse arrays (from non-sequential indices)
 */
function parseBracketFilters(query: Record<string, any>): Record<string, any> | undefined {
  const filters: Record<string, any> = {};

  for (const key in query) {
    if (!key.startsWith('filters[')) continue;

    // Match: filters[fieldName] or filters[fieldName][arrayIndex]
    const matches = key.match(/filters\[([^\]]+)\](?:\[([^\]]+)\])?/);
    if (!matches) continue;

    const filterKey = matches[1];
    const index = matches[2];
    const value = query[key];

    if (index !== undefined) {
      // Array value: filters[createdAt][0], filters[createdAt][1]
      if (!filters[filterKey]) {
        filters[filterKey] = [];
      }
      if (Array.isArray(filters[filterKey])) {
        filters[filterKey][parseInt(index, 10)] = value;
      }
    } else {
      // Scalar value: filters[status]
      filters[filterKey] = value;
    }
  }

  // Clean up sparse arrays (e.g., if indices 0 and 2 are set but not 1)
  for (const key in filters) {
    if (Array.isArray(filters[key])) {
      filters[key] = filters[key].filter(
        (item: any) => item !== undefined,
      );
    }
  }

  return Object.keys(filters).length > 0 ? filters : undefined;
}
