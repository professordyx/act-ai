import { createFileRoute, Link } from "@tanstack/react-router";
import PublicFooter from "@/components/landing/PublicFooter";
import ContactForm from "@/components/contact/ContactForm";

export const Route = createFileRoute("/contato")({
  head: () => ({
    meta: [
      { title: "Contato · Act AI Atas Auditáveis" },
      {
        name: "description",
        content:
          "Fale com a equipe do Act AI: dúvidas sobre atas auditáveis, implantação, assentos e conformidade ISO 9001, ISO 22000 e HACCP.",
      },
    ],
  }),
  component: ContatoPage,
});

function ContatoPage() {
  return (
    <div className="min-h-screen bg-[#f6efe2] font-body text-[#17303d]">
      <header className="mx-auto flex max-w-[1180px] items-center justify-between px-6 py-6 md:px-16">
        <Link to="/" className="font-heading text-lg font-bold uppercase text-[#17303d]">
          Act AI · Atas Auditáveis
        </Link>
        <Link to="/sobre" className="text-sm font-bold text-[#2f6b56] underline-offset-4 hover:underline">
          Sobre o Act AI
        </Link>
      </header>

      <main className="mx-auto grid max-w-[1180px] gap-10 px-6 pb-16 md:grid-cols-[1fr_1.2fr] md:px-16">
        <div className="flex flex-col gap-5">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#2f6b56]">Contato</p>
          <h1 className="font-heading text-[36px] font-bold uppercase leading-[1.1] text-[#17303d] sm:text-[44px]">
            Fale com a gente
          </h1>
          <p className="text-[17px] leading-[1.7] text-[#44596a]">
            Conte como sua equipe conduz reuniões hoje e quais normas precisa comprovar. Respondemos com um roteiro de
            implantação, uma demonstração do fluxo de aprovação e o custo por assento para o seu tamanho de time.
          </p>
          <p className="text-[15px] leading-[1.7] text-[#44596a]">
            Já usa o Act AI? O suporte está dentro do app, no botão de ajuda no canto da tela, com histórico das
            conversas anteriores.
          </p>
        </div>

        <ContactForm />
      </main>

      <PublicFooter />
    </div>
  );
}