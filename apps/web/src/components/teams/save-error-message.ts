import { ApiError } from "../../api/client";

export const saveErrorMessage = (err: unknown, signInMessage: string) => {
  if (!(err instanceof ApiError)) return "Could not reach the server. Please try again.";
  if (err.status === 401) return signInMessage;
  if (err.status === 403) return "You don't have access to teams";
  return err.serverMessage ?? `Saving failed (${err.status})`;
};
