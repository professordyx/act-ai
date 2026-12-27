import { Link } from "@tanstack/react-router";

const LOGO = "https://media.base44.com/images/public/workspaces/67dcbb69c0affc59bd5d5020/brands/402f67444_website_logo_addc7423.png";

export default function PublicFooter() {
  return (
    <footer className="border-t border-[#e4d9c2] bg-[#f6efe2] px-6 py-10 md:px-16">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <span className="font-heading text-lg font-bold uppercase text-[#17303d]">Act AI · Atas Auditáveis</span>
          <span className="text-sm text-[#44596a]">Reuniões com rastreabilidade e conformidade.</span>
        </div>
        <nav aria-label="Links do rodapé" className="flex flex-wrap items-center gap-6 text-sm font-semibold text-[#17303d]">
          <Link to="/" className="transition-colors hover:text-[#2f6b56]">Início</Link>
          <Link to="/sobre" className="transition-colors hover:text-[#2f6b56]">Sobre</Link>
          <Link to="/contato" className="transition-colors hover:text-[#2f6b56]">Contato</Link>
          <a
            href="https://dioceliogoulart.com.br"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 transition-opacity hover:opacity-80"
            title="dioceliogoulart.com.br"
          >
            <img src={LOGO} alt="Diocélio Goulart" className="h-6 w-auto rounded bg-white px-1.5 py-0.5" />
          </a>
        </nav>
      </div>
    </footer>
  );
}