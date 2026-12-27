import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2 } from "lucide-react";

const EMPTY = { name: "", email: "", message: "" };

export default function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await base44.entities.ContactMessage.create(form);
      setForm(EMPTY);
      setSent(true);
    } catch (err) {
      setError(err?.message || "Não foi possível enviar sua mensagem. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-[20px] border border-[#e4d9c2] bg-white p-8 shadow-[0_12px_28px_rgba(23,48,61,0.1)]">
        <CheckCircle2 className="h-8 w-8 text-[#2f6b56]" aria-hidden="true" />
        <h2 className="font-heading text-2xl font-bold uppercase text-[#17303d]">Mensagem enviada</h2>
        <p className="text-[15px] leading-[1.6] text-[#44596a]">
          Recebemos seu contato e respondemos pelo e-mail informado em até dois dias úteis.
        </p>
        <Button variant="outline" className="rounded-xl" onClick={() => setSent(false)}>
          Enviar outra mensagem
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 rounded-[20px] border border-[#e4d9c2] bg-white p-8 shadow-[0_12px_28px_rgba(23,48,61,0.1)]"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="contact-name">Nome</Label>
        <Input id="contact-name" value={form.name} onChange={set("name")} required maxLength={120} placeholder="Seu nome" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="contact-email">E-mail</Label>
        <Input id="contact-email" type="email" value={form.email} onChange={set("email")} required maxLength={160} placeholder="voce@empresa.com" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="contact-message">Mensagem</Label>
        <Textarea
          id="contact-message"
          value={form.message}
          onChange={set("message")}
          required
          maxLength={2000}
          rows={6}
          placeholder="Conte o que sua equipe precisa: número de reuniões por mês, normas que audita, dúvidas sobre o fluxo de aprovação."
        />
      </div>
      {error ? <p className="text-sm font-semibold text-destructive">{error}</p> : null}
      <Button type="submit" disabled={saving} className="self-start rounded-xl px-8 py-4 font-bold">
        {saving ? "Enviando..." : "Enviar mensagem"}
      </Button>
    </form>
  );
}