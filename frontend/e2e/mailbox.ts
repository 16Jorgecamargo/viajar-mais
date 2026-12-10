import { expect, type APIRequestContext, type APIResponse } from "@playwright/test";

const MAILPIT_URL = process.env.E2E_MAILPIT_URL ?? "http://localhost:8025";

interface MailpitMessage {
  Subject: string;
  To: { Address: string }[];
}

export async function readVerificationCode(email: string): Promise<string> {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const response = await fetch(`${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    if (response.ok) {
      const body = (await response.json()) as { messages: MailpitMessage[] };
      const code = body.messages.map((message) => /(\d{6})/.exec(message.Subject)?.[1]).find((value): value is string => Boolean(value));
      if (code) return code;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`Nenhum código de confirmação chegou para ${email} em ${MAILPIT_URL}`);
}

export async function confirmRegistration(context: APIRequestContext, baseUrl: string, registered: APIResponse, email: string): Promise<void> {
  const body = (await registered.json()) as { verificationRequired: boolean };
  if (!body.verificationRequired) return;
  const code = await readVerificationCode(email);
  const verified = await context.post(`${baseUrl}/auth/verify-email`, { data: { email, code } });
  expect(verified.ok(), await verified.text()).toBeTruthy();
}
