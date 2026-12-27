import { createFileRoute, Link } from "@tanstack/react-router";
import PublicFooter from "@/components/landing/PublicFooter";

export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre o Act AI · Atas de reunião auditáveis" },
      {
        name: "description",
        content:
          "Conheça o Act AI: software que grava, transcreve, gera e aprova atas de reunião com trilha de auditoria para ISO 9001, ISO 22000 e HACCP.",
      },
    ],
  }),
  component: SobrePage,
});

function SobrePage() {
  return (
    <div className="min-h-screen bg-[#f6efe2] font-body text-[#17303d]">
      <header className="mx-auto flex max-w-[1180px] items-center justify-between px-6 py-6 md:px-16">
        <Link to="/" className="font-heading text-lg font-bold uppercase text-[#17303d]">
          Act AI · Atas Auditáveis
        </Link>
        <Link to="/contato" className="text-sm font-bold text-[#2f6b56] underline-offset-4 hover:underline">
          Falar com a gente
        </Link>
      </header>

      <main className="mx-auto flex max-w-[820px] flex-col gap-6 px-6 pb-16 md:px-16">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#2f6b56]">Sobre</p>
        <h1 className="font-heading text-[36px] font-bold uppercase leading-[1.1] text-[#17303d] sm:text-[48px]">
          Atas de reunião que resistem a uma auditoria
        </h1>

        <p className="text-[17px] leading-[1.7] text-[#44596a]">
          O Act AI é um software de gestão de atas de reunião feito para organizações que precisam provar, em uma
          auditoria, o que foi decidido, por quem e quando. A plataforma grava a reunião direto no navegador ou recebe
          um arquivo de áudio, transcreve a conversa, organiza o conteúdo em uma ata estruturada e conduz o documento
          por um fluxo obrigatório de revisão e aprovação. Cada etapa fica registrada em uma trilha de auditoria, e a
          versão aprovada recebe um hash SHA-256 que comprova que o texto não foi alterado depois da assinatura.
        </p>

        <p className="text-[17px] leading-[1.7] text-[#44596a]">
          O Act AI foi pensado para equipes de qualidade, compliance, operações e diretoria de empresas de alimentos,
          farmacêuticas, indústrias e prestadores de serviços certificados por normas como ISO 9001, ISO 22000, BRC e
          HACCP. É para quem hoje depende de atas em Word, e-mails soltos e pastas compartilhadas, e descobre o problema
          só quando o auditor pede a evidência. Também atende consultorias que conduzem reuniões de análise crítica e
          precisam entregar documentação consistente para vários clientes ao mesmo tempo.
        </p>

        <p className="text-[17px] leading-[1.7] text-[#44596a]">
          A plataforma apoia português, inglês e espanhol, oferece modelos de ata configuráveis, extrai itens de ação
          com responsável e prazo, mantém busca em todo o repositório de reuniões e permite exportar a ata aprovada em
          PDF com o histórico de versões. O acesso é controlado por papéis (organizador, revisor, aprovador e auditor),
          e a cobrança é feita por assento, para que a organização pague apenas pelas pessoas que realmente participam
          do fluxo.
        </p>

        <p className="text-[17px] leading-[1.7] text-[#44596a]">
          O Act AI é desenvolvido por Diocélio Goulart, consultor de inovação e transformação digital que acompanha
          equipes de qualidade na implantação de sistemas de gestão. O produto nasceu de um problema recorrente nessas
          implantações: reuniões bem conduzidas que se perdem na documentação. Hoje o desenvolvimento continua próximo
          dos clientes, com cada nova versão validada em auditorias reais.
        </p>

        <Link
          to="/contato"
          className="mt-2 inline-flex w-fit items-center justify-center rounded-xl border-2 border-[#2f6b56] bg-[#2f6b56] px-8 py-4 text-[15px] font-bold text-white transition-shadow hover:shadow-[0_8px_22px_rgba(23,48,61,0.25)]"
        >
          Fale com a gente
        </Link>
      </main>

      <PublicFooter />
    </div>
  );
}