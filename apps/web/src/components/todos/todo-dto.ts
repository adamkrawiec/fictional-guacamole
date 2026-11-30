// A todo as the API returns it (apps/api/prisma/schema.prisma, model Todo)
export type TodoDto = {
  id: number;
  title: string;
  done: boolean;
  createdAt: string;
  updatedAt: string;
};
