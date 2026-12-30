// Regras de isolamento conferidas no servidor. Sem dependências (SDK, request, React),
// para poderem ser exercitadas pelos testes com `npm test` (node --test tests).

// Uma gravação só pode ser transcrita na reunião a que pertence e por quem a enviou.
// Admin continua sujeito ao isolamento entre reuniões.
export const recordingAccess = ({ isAdmin, email }, meetingId, recording) => {
  if (!recording) return { ok: false, reason: "missing" };
  if (recording.meetingId !== meetingId) return { ok: false, reason: "other_meeting" };
  const owner = String(recording.uploadedByUserId || "").toLowerCase();
  if (!isAdmin && owner !== String(email || "").toLowerCase()) return { ok: false, reason: "other_uploader" };
  return { ok: true };
};

// Texto do usuário nunca é interpolado cru em e-mail: sem tags, sem quebras de linha
// no assunto e sem URLs clicáveis (phishing em nome do app).
export const cleanEmailText = (value, max, keepLines = false) => {
  let s = String(value || "").replace(/[<>]/g, "").replace(/https?:\/\//gi, (m) => m.replace("://", "[:]//"));
  s = keepLines ? s.replace(/[\r\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ") : s.replace(/\s+/g, " ");
  return s.slice(0, max).trim();
};

// Só ativa o plano quando a compra paga é a do checkout que criamos, com os assentos
// e o valor por assento compatíveis com o que ficou pendente na conta.
export const paidCheckout = (purchases, { checkoutId, seats, amountCents }) => {
  if (!checkoutId) return null;
  const paid = (purchases || []).find(
    (p) => String(p?.checkout_id || "") === String(checkoutId) && ["paid", "succeeded", "active"].includes(String(p?.status || "").toLowerCase()),
  );
  if (!paid) return null;
  const items = Array.isArray(paid.items) ? paid.items.filter(Boolean) : [];
  const item = items.find((i) => i?.quantity != null) || items[0];
  if (item?.quantity != null && Number(item.quantity) !== seats) return null;
  if (item?.amount != null && Number(item.amount) !== amountCents) return null;
  return paid;
};

export const normalizeRecipients = (to) =>
  [...new Set([].concat(to).filter(Boolean).map((t) => String(t).toLowerCase()))].slice(0, 50);

// Só usuários registrados no app recebem e-mail; endereços livres informados no
// fluxo de reunião são descartados.
export const registeredRecipients = (candidates, users) => {
  const allowed = new Set((users || []).map((u) => String(u?.email || "").toLowerCase()).filter(Boolean));
  return [...new Set(candidates)].filter((email) => allowed.has(email));
};