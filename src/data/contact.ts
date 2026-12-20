import { emailProblem } from "./checkout";

export const ABOUT_PATH = "/about";
export const CONTACT_PATH = "/contact";

export const SHOP_CITY = "Ann Arbor";
export const SHOP_REGION = "Michigan";
export const SHOP_REGION_CODE = "MI";
export const SHOP_COUNTRY = "US";
export const SHOP_LOCATION = `${SHOP_CITY}, ${SHOP_REGION}`;

/** Handle named for this shop. Live profile was not confirmed, so pages show it as text only. */
export const INSTAGRAM_HANDLE = "muaythairingcards";

export const CONTACT_REPLY = "within 1 business day";

export const CONTACT_NAME_MAX = 120;
export const CONTACT_MESSAGE_MAX = 4000;

export type ContactMessageRequest = {
  name: string;
  email: string;
  message: string;
};

export type ContactMessageResponse = {
  status: "ready" | "failed";
  message: string;
};

export function nameProblem(name: string): string | undefined {
  const value = name.trim();
  if (!value) return "Required";
  if (value.length > CONTACT_NAME_MAX) return "Too long";
  return undefined;
}

export function messageProblem(message: string): string | undefined {
  const value = message.trim();
  if (!value) return "Required";
  if (value.length > CONTACT_MESSAGE_MAX) return "Too long";
  return undefined;
}

export function contactProblems(input: {
  name: string;
  email: string;
  message: string;
}): { name?: string; email?: string; message?: string } {
  const problems: { name?: string; email?: string; message?: string } = {};
  const nameIssue = nameProblem(input.name);
  if (nameIssue) problems.name = nameIssue;
  const emailIssue = emailProblem(input.email);
  if (emailIssue) problems.email = emailIssue;
  const messageIssue = messageProblem(input.message);
  if (messageIssue) problems.message = messageIssue;
  return problems;
}
