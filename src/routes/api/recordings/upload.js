// Upload de gravação mediado pelo servidor: o arquivo chega autenticado, a permissão é
// conferida na reunião, a duração é derivada dos bytes e o armazenamento privado é
// gravado já vinculado ao remetente. O cliente nunca informa uma URI de arquivo.
import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { FREE_DURATION_MESSAGE, PLAN, billingState } from "@/lib/billing-core";
import { probeAudioDuration } from "@/lib/audio-duration.server";
import { audit, db, getMeetingFor, loadMe } from "@/lib/meeting-core";

const MAX_BYTES = 40 * 1024 * 1024;
const LOCKED = ["em_revisao", "aguardando_aprovacao", "aprovada", "arquivada"];
const json = (body, status = 200) => Response.json(body, { status });

export const Route = createFileRoute("/api/recordings/upload")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ request, context }) => {
        let form;
        try {
          form = await request.formData();
        } catch {
          return json({ error: "Envio inválido." }, 400);
        }
        const meetingId = String(form.get("meetingId") || "").slice(0, 60);
        const file = form.get("file");
        if (!meetingId || !(file instanceof File) || !file.size) return json({ error: "Envie o arquivo da gravação." }, 400);
        if (file.size > MAX_BYTES) return json({ error: "Arquivo maior que 40 MB." }, 413);

        const sdb = db(context);
        try {
          const me = await loadMe(sdb, context.user);
          const { m, rel } = await getMeetingFor(sdb, me, meetingId);
          if (!rel.canEdit) return json({ error: "Sem permissão para enviar gravação" }, 403);
          if (LOCKED.includes(m.status)) return json({ error: "A reunião não aceita novas gravações neste status" }, 400);

          const bytes = new Uint8Array(await file.arrayBuffer());
          const durationSeconds = probeAudioDuration(bytes, file.type);
          const state = await billingState(sdb, me);
          if (!state.isPaid) {
            if (durationSeconds == null) {
              return json({ error: "Não foi possível verificar a duração do arquivo. Envie um áudio WebM, OGG, MP4/M4A, MP3 ou WAV." }, 422);
            }
            if (durationSeconds > PLAN.freeMaxMinutes * 60) return json({ error: FREE_DURATION_MESSAGE }, 402);
          }

          const uploaded = await sdb.integrations.Core.UploadPrivateFile({ file });
          const fileUri = uploaded?.file_uri;
          if (!fileUri) return json({ error: "Não foi possível armazenar a gravação." }, 502);

          const r = await sdb.entities.Recording.create({
            meetingId: m.id,
            fileName: file.name || "gravacao",
            fileUrl: fileUri,
            fileSizeBytes: file.size,
            mimeType: file.type || undefined,
            durationSeconds: durationSeconds == null ? undefined : Math.round(durationSeconds),
            uploadedByUserId: me.email,
            uploadedAt: new Date().toISOString(),
            processingStatus: "enviado",
          });
          await sdb.entities.Meeting.update(m.id, { latestRecordingId: r.id, status: m.status === "aguardando_upload" ? "gravacao_enviada" : m.status });
          await audit(sdb, me, { entityType: "recording", entityId: r.id, meetingId: m.id, eventType: "gravacao_enviada", description: `Gravação "${file.name}" enviada (armazenamento privado)` });
          return json({ id: r.id, durationSeconds: durationSeconds == null ? null : Math.round(durationSeconds) });
        } catch (err) {
          console.log("[recordings/upload] falhou", err?.message);
          return json({ error: String(err?.message || "Falha ao enviar a gravação.") }, err?.status || 500);
        }
      },
    },
  },
});