import Joi from "joi";

export type PageParams = {
  page: number;
  pageSize: number;
};

export type PaginationMeta = PageParams & {
  totalCount: number;
  pageCount: number;
};

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

const pageParamsSchema = Joi.object<PageParams>({
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
}).unknown(true);

export type ParsedPageParams =
  | { ok: true; value: PageParams }
  | { ok: false; error: string };

export function parsePageParams(query: unknown): ParsedPageParams {
  const { value, error } = pageParamsSchema.validate(query ?? {});
  if (error) return { ok: false, error: error.message };
  return { ok: true, value: { page: value.page, pageSize: value.pageSize } };
}

export const pageArgs = ({ page, pageSize }: PageParams) => ({
  skip: (page - 1) * pageSize,
  take: pageSize,
});

export const paginationMeta = (
  { page, pageSize }: PageParams,
  totalCount: number,
): PaginationMeta => ({
  page,
  pageSize,
  totalCount,
  pageCount: Math.ceil(totalCount / pageSize),
});
