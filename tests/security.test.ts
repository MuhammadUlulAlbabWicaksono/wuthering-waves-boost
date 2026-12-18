import test from "node:test";
import assert from "node:assert/strict";
import { createReviewToken, verifyReviewToken } from "../lib/review-token";
import { checkRateLimit, getClientIpFromHeaders } from "../lib/rate-limit";
import { isValidEmail, isValidHttpsProofUrl, isValidUuid } from "../lib/validators";

test("Validators: UUID, Email, and strict HTTPS proof URL anti-XSS checks", () => {
  assert.equal(isValidUuid("4dd383ce-3a5a-4b6e-bd80-847af35fcca6"), true);
  assert.equal(isValidUuid("not-a-uuid"), false);
  assert.equal(isValidUuid(null), false);

  assert.equal(isValidEmail("rover@example.com"), true);
  assert.equal(isValidEmail("bad-email"), false);
  assert.equal(isValidEmail(`${"a".repeat(145)}@example.com`), false);

  assert.equal(isValidHttpsProofUrl("https://i.imgur.com/proof.webp"), true);
  assert.equal(isValidHttpsProofUrl("https://abc123.public.blob.vercel-storage.com/proof.png"), true);
  assert.equal(isValidHttpsProofUrl("https://cdn.discordapp.com/attachments/1/2/proof.jpg"), true);
  assert.equal(isValidHttpsProofUrl("https://res.cloudinary.com/demo/image/upload/proof.webp"), true);
  assert.equal(isValidHttpsProofUrl("http://i.imgur.com/proof.webp"), false);
  assert.equal(isValidHttpsProofUrl("https://evil.example.com/proof.webp"), false);
  assert.equal(isValidHttpsProofUrl("https://i.imgur.com.evil.com/proof.webp"), false);
  assert.equal(isValidHttpsProofUrl("https://user:pass@i.imgur.com/proof.webp"), false);
  assert.equal(isValidHttpsProofUrl("javascript:alert(1)"), false);
  assert.equal(isValidHttpsProofUrl("data:text/html,<script>alert(1)</script>"), false);
});

test("ReviewToken: HMAC signing, constant-time verification, and production fail-closed", () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevNextAuth = process.env.NEXTAUTH_SECRET;
  const prevMidtrans = process.env.MIDTRANS_SERVER_KEY;

  try {
    process.env.NEXTAUTH_SECRET = "unit-test-secret-key-32-chars-min";
    const orderId = "4dd383ce-3a5a-4b6e-bd80-847af35fcca6";
    const token = createReviewToken(orderId);
    assert.equal(token.length, 64);
    assert.equal(verifyReviewToken(orderId, token), true);
    assert.equal(verifyReviewToken("00000000-0000-4000-8000-000000000000", token), false);
    assert.equal(verifyReviewToken(orderId, "0".repeat(64)), false);
    assert.equal(verifyReviewToken(orderId, ""), false);

    // Fail-closed in production when secrets are absent
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    delete process.env.NEXTAUTH_SECRET;
    delete process.env.MIDTRANS_SERVER_KEY;
    assert.throws(() => createReviewToken(orderId));
    assert.equal(verifyReviewToken(orderId, token), false);
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
    if (prevNextAuth !== undefined) process.env.NEXTAUTH_SECRET = prevNextAuth;
    else delete process.env.NEXTAUTH_SECRET;
    if (prevMidtrans !== undefined) process.env.MIDTRANS_SERVER_KEY = prevMidtrans;
    else delete process.env.MIDTRANS_SERVER_KEY;
  }
});

test("RateLimiter: prioritizes trusted proxy IP headers and enforces sliding window", async () => {
  const h1 = new Headers({
    "x-forwarded-for": "1.1.1.1",
    "x-vercel-forwarded-for": "203.0.113.9, 10.0.0.1",
  });
  assert.equal(getClientIpFromHeaders(h1), "203.0.113.9");

  const h2 = new Headers({
    "x-forwarded-for": "1.1.1.1",
    "x-real-ip": "198.51.100.42",
  });
  assert.equal(getClientIpFromHeaders(h2), "198.51.100.42");

  const key = `unit-test-rl:${Date.now()}`;
  let allowed = 0;
  let blocked = 0;
  for (let i = 0; i < 5; i++) {
    const res = await checkRateLimit(key, { limit: 3, windowMs: 60_000 });
    if (res.allowed) allowed++;
    else blocked++;
  }
  assert.equal(allowed, 3);
  assert.equal(blocked, 2);
});
