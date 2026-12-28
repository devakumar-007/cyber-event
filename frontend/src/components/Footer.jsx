import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-[#9CAAC2]/12 bg-[#080D1B]/80 py-6">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-[#9CAAC2] sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#00D9FF]" />
          <span className="font-bold tracking-wider text-white">CYBERSHIELD</span>
          <span className="text-[#6E7E9B]">
            &middot; Digital Forensics, Privacy &amp; Cloud Security
          </span>
        </div>
        <div className="flex flex-wrap gap-5">
          <Link to="/scanner" className="hover:text-[#00D9FF]">
            Scanner
          </Link>
          <Link to="/link-checker" className="hover:text-[#00D9FF]">
            Link Checker
          </Link>
          <Link to="/report-scam" className="hover:text-[#00D9FF]">
            Report Scam
          </Link>
          <Link to="/awareness" className="hover:text-[#00D9FF]">
            Awareness
          </Link>
          <Link to="/quiz" className="hover:text-[#00D9FF]">
            Quiz
          </Link>
        </div>
      </div>
    </footer>
  );
}
