import { CONTACT_EMAIL } from "@/data/checkout";
import {
  contactProblems,
  type ContactMessageRequest,
  type ContactMessageResponse,
} from "@/data/contact";
import { sendContactMessage } from "@/lib/contact-mail";

const fail = (message: string, status = 400) =>
  Response.json({ status: "failed", message } satisfies ContactMessageResponse, { status });

export async function POST(request: Request) {
  let body: Partial<ContactMessageRequest>;
  try {
    body = await request.json();
  } catch {
    return fail("Send the message as JSON.");
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const problems = contactProblems({ name, email, message });
  if (problems.name || problems.email || problems.message) {
    return fail(problems.name ?? problems.email ?? problems.message ?? "Check the form and try again.");
  }

  const result = await sendContactMessage({ name, email, message });
  if (result === "unconfigured") {
    return fail(`The form cannot send mail right now. Write to ${CONTACT_EMAIL} instead.`, 503);
  }
  if (result === "failed") {
    return fail(`Could not send your message. Write to ${CONTACT_EMAIL} or try again in a moment.`, 503);
  }

  return Response.json({
    status: "ready",
    message: "We reply within 1 business day.",
  } satisfies ContactMessageResponse);
}
