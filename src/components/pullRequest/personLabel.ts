/** The parts of a user a comment or review shows */
interface PersonLike {
  name?: string | null;
  username?: string | null;
}

/**
 * The name to show for a comment author or reviewer: their Omni account name,
 * falling back to their handle
 */
export const personName = (person: PersonLike | null | undefined) =>
  person?.name?.trim() || person?.username?.trim() || "Unknown";

/**
 * Avatar fallback initials: the first letters of the first two words of a
 * name, or the first two letters of a single word
 */
export const initialsFor = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    words.length > 1
      ? `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`
      : (words[0]?.slice(0, 2) ?? "");

  return initials.toUpperCase() || "?";
};
