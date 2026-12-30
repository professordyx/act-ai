import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { cleanEmailText, normalizeRecipients, paidCheckout, recordingAccess, registeredRecipients } from "../src/lib/security-guards.js";
import { probeAudioDuration } from "../src/lib/audio-duration.server.js";

const ROOT = resolve(import.meta.dirname, "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const me = { email: "ana@empresa.com", isAdmin: false };
const admin = { email: "admin@empresa.com", isAdmin: true };
const rec = (patch = {}) => ({ meetingId: "m1", uploadedByUserId: "ana@empresa.com", ...patch });

test("gravação só é acessível na própria reunião", () => {
  assert.equal(recordingAccess(me, "m1", rec()).ok, true);
  assert.deepEqual(recordingAccess(me, "m2", rec()), { ok: false, reason: "other_meeting" });
  assert.deepEqual(recordingAccess(me, "m1", null), { ok: false, reason: "missing" });
});

test("gravação de outro usuário não é acessível, mesmo na mesma reunião", () => {
  assert.deepEqual(recordingAccess(me, "m1", rec({ uploadedByUserId: "bia@empresa.com" })), {
    ok: false,
    reason: "other_uploader",
  });
  assert.equal(recordingAccess({ email: "ANA@empresa.com", isAdmin: false }, "m1", rec()).ok, true);
});

test("admin não fura o isolamento entre reuniões", () => {
  assert.equal(recordingAccess(admin, "m1", rec({ uploadedByUserId: "bia@empresa.com" })).ok, true);
  assert.deepEqual(recordingAccess(admin, "m2", rec()), { ok: false, reason: "other_meeting" });
});

test("confirmação só aceita a compra do checkout criado, com assentos e valor compatíveis", () => {
  const criteria = { checkoutId: "cs_1", seats: 3, amountCents: 500 };
  const purchase = (patch = {}) => ({ checkout_id: "cs_1", status: "paid", items: [{ amount: 500, quantity: 3 }], ...patch });
  assert.ok(paidCheckout([purchase()], criteria));
  assert.equal(paidCheckout([purchase({ checkout_id: "cs_antigo" })], criteria), null);
  assert.equal(paidCheckout([purchase({ status: "pending" })], criteria), null);
  assert.equal(paidCheckout([purchase({ items: [{ amount: 500, quantity: 5 }] })], criteria), null);
  assert.equal(paidCheckout([purchase({ items: [{ amount: 900, quantity: 3 }] })], criteria), null);
  assert.equal(paidCheckout([purchase()], { ...criteria, checkoutId: null }), null);
  assert.equal(paidCheckout([], criteria), null);
});

test("duração do áudio é derivada dos bytes do arquivo", () => {
  const bytes = new Uint8Array(120);
  const put = (offset, value) => {
    for (let i = 0; i < value.length; i++) bytes[offset + i] = value.charCodeAt(i);
  };
  const u32 = (offset, value) => {
    bytes[offset] = value & 255;
    bytes[offset + 1] = (value >> 8) & 255;
    bytes[offset + 2] = (value >> 16) & 255;
    bytes[offset + 3] = (value >> 24) & 255;
  };
  put(0, "RIFF");
  u32(4, 112);
  put(8, "WAVE");
  put(12, "fmt ");
  u32(16, 16);
  u32(28, 16000); // byteRate: 16.000 bytes por segundo
  put(36, "data");
  u32(40, 32000); // 32.000 bytes de áudio = 2 segundos
  assert.equal(probeAudioDuration(bytes), 2);
  assert.equal(probeAudioDuration(new Uint8Array(80), "audio/desconhecido"), null);
});

test("assunto de e-mail é sanitizado: sem tags, sem quebras de linha e sem URL clicável", () => {
  const out = cleanEmailText('Revisão <script>x</script>\nAta: "Projeto"\r\nhttp://malicioso.example', 140);
  assert.equal(out.includes("<"), false);
  assert.equal(out.includes(">"), false);
  assert.equal(out.includes("\n"), false);
  assert.equal(out.includes("\r"), false);
  assert.equal(out.includes("http://"), false);
  assert.match(out, /^Revisão .*Ata: "Projeto"/);
});

test("corpo do e-mail mantém quebras de linha e é truncado", () => {
  const body = cleanEmailText("Olá,\n\nMotivo: <b>falhou</b>\nhttps://malicioso.example", 1200, true);
  assert.ok(body.includes("\n"));
  assert.equal(body.includes("<b>"), false);
  assert.equal(body.includes("https://"), false);
  assert.equal(cleanEmailText("x".repeat(5000), 1200, true).length, 1200);
});

test("somente usuários registrados no app recebem e-mail", () => {
  const candidates = normalizeRecipients([
    "Ana@Empresa.com",
    "ana@empresa.com",
    "intruso@fora.example",
    "revisor@empresa.com",
    null,
  ]);
  assert.deepEqual(candidates, ["ana@empresa.com", "intruso@fora.example", "revisor@empresa.com"]);
  const users = [{ email: "ana@empresa.com" }, { email: "REVISOR@empresa.com" }];
  assert.deepEqual(registeredRecipients(candidates, users), ["ana@empresa.com", "revisor@empresa.com"]);
  assert.deepEqual(registeredRecipients(candidates, []), []);
});

test("lista de destinatários é limitada a 50 endereços", () => {
  const many = Array.from({ length: 80 }, (_, i) => `u${i}@empresa.com`);
  assert.equal(normalizeRecipients(many).length, 50);
});

test("rota /api/diag removida e sem referências", () => {
  assert.equal(existsSync(join(ROOT, "src/routes/api/diag.js")), false);
  const offenders = walk(join(ROOT, "src")).filter((file) => readFileSync(file, "utf8").includes("api/diag"));
  assert.deepEqual(offenders.map((f) => f.replace(`${ROOT}/`, "")), []);
});

test("checkout e upload de gravação exigem usuário autenticado", () => {
  assert.match(read("src/routes/api/create-checkout-session.js"), /middleware: \[requireUserRoute\]/);
  assert.match(read("src/routes/api/recordings/upload.js"), /middleware: \[requireUserRoute\]/);
});

test("a gravação nasce no servidor, a partir do arquivo recebido", () => {
  assert.doesNotMatch(read("src/lib/meetings-fns.js"), /fileUri/);
  assert.match(read("src/lib/meetings-fns.js"), /recordingAccess\(me, m\.id, rec\)/);
  assert.match(read("src/routes/api/recordings/upload.js"), /probeAudioDuration\(/);
  assert.match(read("src/lib/meeting-core.js"), /registeredRecipients\(/);
});