export const escapeLikePattern = (text: string) => text.replace(/[\\%_]/g, "\\$&");

export function isLongEnough(text: string, minLength: number) {
  return text.length >= minLength;
}

export function firstWord(text: string) {
  return text.split(" ")[0];
}
