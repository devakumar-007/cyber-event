import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertCircle, ArrowLeft, BookOpenCheck, Calendar, Loader2 } from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { extractApiError, fetchAwarenessById } from "../services/api";

export default function AwarenessDetail() {
  const { contentId } = useParams();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAwarenessById(contentId)
      .then((res) => active && setArticle(res))
      .catch((err) => active && setError(extractApiError(err, "Guide not found.")))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [contentId]);

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="mb-5">
        <Link to="/awareness">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" /> Back to Awareness Library
          </Button>
        </Link>
      </div>

      {loading ? (
        <Card className="flex justify-center py-16 text-sm text-[#9CAAC2]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#00D9FF]" /> Loading article...
        </Card>
      ) : error || !article ? (
        <Card className="border-[#FF5470]/40 p-10 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-[#FF5470]" />
          <h1 className="mt-4 text-xl font-bold text-white">Article Unavailable</h1>
          <p className="mt-2 text-sm text-[#9CAAC2]">{error}</p>
        </Card>
      ) : (
        <Card className="p-7 sm:p-10">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00D9FF]/35 bg-[#00D9FF]/12 px-3 py-1 font-semibold text-[#00D9FF]">
              <BookOpenCheck className="h-3.5 w-3.5" /> {article.category}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#9CAAC2]">
              <Calendar className="h-3.5 w-3.5" /> Updated {new Date(article.updated_at).toLocaleDateString()}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold text-white">{article.title}</h1>
          <p className="mt-4 border-b border-[#9CAAC2]/14 pb-6 text-base text-[#C8D4EA]">{article.description}</p>
          <div className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-[#D8E2F4] sm:text-base">{article.content}</div>
          <div className="mt-10 flex flex-wrap gap-3 border-t border-[#9CAAC2]/14 pt-6">
            <Link to="/quiz"><Button variant="primary">Test Your Knowledge</Button></Link>
            <Link to="/report-scam"><Button variant="outline">Report Related Scam</Button></Link>
          </div>
        </Card>
      )}
    </motion.main>
  );
}
