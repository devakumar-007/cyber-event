import { useRef, useState } from "react";
import { motion } from "framer-motion";
import jsQR from "jsqr";
import {
  AlertCircle,
  AlertTriangle,
  Loader2,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import Card from "../components/Card";
import Button from "../components/Button";
import { extractApiError, inspectQrPayload } from "../services/api";

const RISK_STYLE = {
  high: { label: "High Risk", border: "border-[#FF5470]/45", bg: "bg-[#FF5470]/12", text: "text-[#FF5470]", icon: ShieldAlert },
  medium: { label: "Medium Risk", border: "border-[#FFB547]/45", bg: "bg-[#FFB547]/12", text: "text-[#FFB547]", icon: AlertTriangle },
  low: { label: "Low Risk (no known threat)", border: "border-[#00E5A8]/40", bg: "bg-[#00E5A8]/12", text: "text-[#00E5A8]", icon: ShieldCheck },
};

export default function QrCodeScanner() {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [decoded, setDecoded] = useState("");
  const [manualText, setManualText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const inspectDecoded = async (text) => {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      setResult(await inspectQrPayload(text));
    } catch (err) {
      setError(extractApiError(err, "Unable to inspect decoded QR destination."));
    } finally {
      setLoading(false);
    }
  };

  const handleImageFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please upload a valid PNG, JPG, or WEBP image containing a QR code.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be under 5 MB.");
      return;
    }
    setError("");
    setDecoded("");
    setResult(null);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      setPreviewUrl(dataUrl);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qr = jsQR(imageData.data, imageData.width, imageData.height);
        if (!qr?.data) {
          setError("No readable QR code found in this image. Try a clearer, well-lit crop.");
          return;
        }
        setDecoded(qr.data);
        inspectDecoded(qr.data);
      };
      img.onerror = () => setError("Unable to decode image file.");
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const theme = result ? RISK_STYLE[result.risk_level] || RISK_STYLE.medium : null;
  const Icon = theme?.icon;

  return (
    <motion.main
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D9FF]">
          Quishing Defense
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold text-white">QR Code Safety Scanner</h1>
        <p className="mt-1.5 text-sm text-[#9CAAC2]">
          Decode QR images locally in your browser and inspect the destination URL
          via Google Safe Browsing v5 &amp; heuristic checks — without ever navigating to it.
        </p>
      </div>

      <Card className="border-2 border-dashed border-[#9CAAC2]/25 p-8 text-center">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => handleImageFile(e.target.files?.[0])}
        />
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#00D9FF]/35 bg-[#00D9FF]/12 text-[#00D9FF]">
          <UploadCloud className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-white">Upload a QR Code Image</h2>
        <p className="mt-1 text-xs text-[#9CAAC2]">
          PNG, JPG, or WEBP (max 5 MB). Image stays inside your browser.
        </p>
        <div className="mt-5">
          <Button variant="primary" onClick={() => inputRef.current?.click()}>
            <QrCode className="h-4 w-4" /> Choose Image
          </Button>
        </div>

        {previewUrl && (
          <div className="mt-6 flex justify-center">
            <img
              src={previewUrl}
              alt="Uploaded QR preview"
              className="max-h-48 rounded-xl border border-[#9CAAC2]/25 bg-white p-2"
            />
          </div>
        )}
      </Card>

      <Card className="p-5">
        <p className="text-xs font-semibold text-[#9CAAC2]">
          Already copied a decoded QR payload (e.g., <code className="text-[#00D9FF]">upi://pay?...</code> or URL)? Inspect it directly:
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="https://example.com or upi://pay?pa=..."
            className="flex-1 rounded-xl border border-[#9CAAC2]/18 bg-[#0B1326] px-4 py-2.5 text-sm text-white placeholder-[#6E7E9B] focus:border-[#00D9FF]/60 focus:outline-none"
          />
          <Button
            variant="secondary"
            disabled={!manualText.trim() || loading}
            onClick={() => {
              setDecoded(manualText.trim());
              inspectDecoded(manualText.trim());
            }}
          >
            Inspect Payload
          </Button>
        </div>
      </Card>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FF5470]/40 bg-[#FF5470]/12 px-4 py-3 text-xs text-[#FF7E94]">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {loading && (
        <Card className="p-8 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#00D9FF]" />
          <p className="mt-3 text-sm text-[#9CAAC2]">Inspecting decoded QR destination safely...</p>
        </Card>
      )}

      {!loading && result && theme && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className={`space-y-4 border p-6 ${theme.border}`}>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#9CAAC2]/14 pb-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${theme.border} ${theme.bg} ${theme.text}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <span className={`text-xs font-bold uppercase tracking-widest ${theme.text}`}>
                    Payload Type: {result.payload_type}
                  </span>
                  <h2 className="text-2xl font-extrabold text-white">{theme.label}</h2>
                </div>
              </div>
              <div className="rounded-xl border border-[#9CAAC2]/15 bg-[#080D1B] px-4 py-2 text-center">
                <p className="text-[10px] uppercase text-[#9CAAC2]">Risk Score</p>
                <p className={`text-2xl font-black ${theme.text}`}>{result.risk_score}/100</p>
              </div>
            </div>

            <div className="rounded-xl border border-[#9CAAC2]/20 bg-[#080D1B] p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#9CAAC2]">
                Decoded Destination (Inert Plain Text — Not Opened)
              </p>
              <p className="mt-1.5 break-all font-mono text-sm text-[#00D9FF]">
                {result.decoded_payload || decoded}
              </p>
            </div>

            {result.threat_labels?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {result.threat_labels.map((label) => (
                  <span key={label} className="rounded-full border border-[#FF5470]/50 bg-[#FF5470]/15 px-3 py-1 text-xs font-bold text-[#FF99AB]">
                    Safe Browsing Match: {label}
                  </span>
                ))}
              </div>
            )}

            <ul className="space-y-1.5 text-sm text-[#C8D4EA]">
              {result.warnings.map((w, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFB547]" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </Card>
        </motion.div>
      )}
    </motion.main>
  );
}
