/**
 * An author's name reduced to what two catalogs agree on: "J. K. Rowling", "J.K. Rowling"
 * and "j k rowling" are one key. Used to find an author of one catalog in the other
 * (Audible and Hardcover share no author ID).
 */
export function authorNameKey(name: string): string {
  return name
    .normalize("NFKD")
    .replaceAll(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, "");
}

export function sameAuthorName(a: string, b: string): boolean {
  const key = authorNameKey(a);
  return key !== "" && key === authorNameKey(b);
}
