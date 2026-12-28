import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  cleanEmailText,
  isRecordingUriBound,
  normalizeRecipients,
  recordingAccess,
  registeredRecipients,
} from "../src/lib/security-guards.js";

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

test("URI de gravação já vinculada não pode ser reaproveitada", () => {
  assert.equal(isRecordingUriBound([]), false);
  assert.equal(isRecordingUriBound(undefined), false);
  assert.equal(isRecordingUriBound([{ id: "r1", meetingId: "m2" }]), true);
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

test("transcrição e notificação continuam ligadas às regras de isolamento", () => {
  assert.match(read("src/lib/meetings-fns.js"), /recordingAccess\(me, m\.id, rec\)/);
  assert.match(read("src/lib/meetings-fns.js"), /isRecordingUriBound\(/);
  assert.match(read("src/lib/meeting-core.js"), /registeredRecipients\(/);
});