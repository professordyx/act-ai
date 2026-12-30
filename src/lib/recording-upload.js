import { getAccessToken } from "@base44/sdk";

// O arquivo vai para o servidor: ele confere a permissão na reunião, deriva a duração
// do próprio áudio e só então grava no armazenamento privado, vinculado ao remetente.
export async function uploadRecording({ meetingId, file }) {
  const form = new FormData();
  form.append("meetingId", meetingId);
  form.append("file", file, file.name || "gravacao");
  const token = getAccessToken();
  const response = await fetch("/api/recordings/upload", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || "Falha ao enviar a gravação.");
  return data;
}