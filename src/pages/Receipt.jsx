import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { Loading, Empty, Disclaimer } from "../components/StateUI";
import { Receipt as ReceiptIcon, Download, Printer, ArrowRight, Shield, CheckCircle, AlertTriangle } from "../components/Icons";
import { api } from "../services/api";

const consultKey = (c) => (c === "in-clinic" ? "inClinic" : c === "video" ? "videoCall" : "audioCall");

// Lazily load the Razorpay checkout script (only needed in live mode).
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

export default function Receipt() {
  const { trackingId } = useParams();
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [justPaid, setJustPaid] = useState(false);

  useEffect(() => {
    let active = true;
    api.getAppointmentByTracking(trackingId).then((a) => {
      if (active) {
        setData(a);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [trackingId]);

  const applyPaid = (updated) => {
    setData((prev) => ({ ...prev, ...updated, paymentStatus: "paid" }));
    setJustPaid(true);
  };

  const handlePay = async () => {
    if (!data) return;
    setPayError("");
    setPaying(true);

    let order;
    try {
      order = await api.createPaymentOrder({ trackingId: data.trackingId });
    } catch (err) {
      setPayError(err.message || t("receipt.payFailed"));
      setPaying(false);
      return;
    }

    // Mock mode (no gateway keys) — simulate a short processing delay, then verify.
    if (order.mode === "mock") {
      try {
        await new Promise((r) => setTimeout(r, 900));
        const updated = await api.verifyPayment({
          trackingId: data.trackingId,
          orderId: order.orderId,
          paymentId: `pay_mock_${Date.now()}`,
          signature: "mock",
        });
        applyPaid(updated);
      } catch (err) {
        setPayError(err.message || t("receipt.payFailed"));
      }
      setPaying(false);
      return;
    }

    // Live mode — open the Razorpay checkout widget.
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      setPayError(t("receipt.payUnavailable"));
      setPaying(false);
      return;
    }

    const rzp = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: "NabhaCure",
      description: t("receipt.title"),
      order_id: order.orderId,
      theme: { color: "#0E7C66" },
      handler: async (response) => {
        try {
          const updated = await api.verifyPayment({
            trackingId: data.trackingId,
            orderId: order.orderId,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          });
          applyPaid(updated);
        } catch (err) {
          setPayError(err.message || t("receipt.payFailed"));
        } finally {
          setPaying(false);
        }
      },
      modal: { ondismiss: () => setPaying(false) },
    });
    rzp.open();
  };

  if (loading) return <Loading />;

  if (!data) {
    return (
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <Empty icon={<ReceiptIcon size={28} />} text={t("receipt.notFound")} />
        <div className="d-flex gap-2 flex-wrap" style={{ justifyContent: "center" }}>
          <Link to="/track" className="btn btn-primary">{t("receipt.track")}</Link>
          <Link to="/doctors" className="btn btn-outline">{t("doctors.title")}</Link>
        </div>
      </div>
    );
  }

  const statusLabel = (s) => t(`appointment.status${s.charAt(0).toUpperCase()}${s.slice(1)}`);
  const paymentLabel = t(`receipt.${data.paymentStatus === "pending" ? "pending" : "paid"}`);

  const rows = [
    [t("receipt.patient"), data.patientName],
    [t("appointment.phone"), data.patientPhone],
    [t("appointment.age"), data.patientAge],
    [t("receipt.doctor"), `${data.doctorName} — ${data.specialization}`],
    [t("receipt.clinic"), `${data.clinic}${data.city ? ", " + data.city : ""}`],
    [t("receipt.date"), data.date],
    [t("receipt.time"), data.slot],
    [t("receipt.consultType"), t(`appointment.${consultKey(data.consultType)}`)],
    [t("receipt.amount"), `₹${data.amount ?? 0}`],
    [t("receipt.status"), statusLabel(data.status)],
    [t("receipt.issuedOn"), data.createdAt ? new Date(data.createdAt).toLocaleString() : "—"],
  ];

  const downloadReceipt = () => {
    const rowsHtml = rows
      .map(([k, v]) => `<tr><td class="k">${escapeHtml(k)}</td><td class="v">${escapeHtml(v)}</td></tr>`)
      .join("");
    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(t("receipt.title"))} — ${escapeHtml(data.trackingId)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; background: #F5F8F7; color: #222; padding: 24px; }
  .receipt { max-width: 560px; margin: 0 auto; background: #fff; border-radius: 14px; padding: 28px; box-shadow: 0 4px 16px rgba(0,0,0,.08); }
  h1 { color: #0E7C66; font-size: 22px; margin: 0 0 4px; }
  .sub { color: #666; font-size: 13px; margin: 0 0 18px; }
  .track { background: #E4F3EF; border: 1px dashed #0E7C66; border-radius: 10px; padding: 12px 16px; margin-bottom: 18px; }
  .track .label { font-size: 12px; color: #555; text-transform: uppercase; letter-spacing: .5px; }
  .track .value { font-size: 20px; font-weight: bold; color: #0E7C66; letter-spacing: 1px; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 8px 0; border-bottom: 1px solid #eee; font-size: 14px; vertical-align: top; }
  td.k { color: #666; width: 45%; }
  td.v { font-weight: 600; text-align: right; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 12px; background: #E4F3EF; color: #0E7C66; }
  .foot { margin-top: 20px; font-size: 12px; color: #888; }
</style>
</head>
<body>
  <div class="receipt">
    <h1>NabhaCure — ${escapeHtml(t("receipt.title"))}</h1>
    <p class="sub">${escapeHtml(t("receipt.subtitle"))}</p>
    <div class="track">
      <div class="label">${escapeHtml(t("receipt.trackingId"))}</div>
      <div class="value">${escapeHtml(data.trackingId)}</div>
    </div>
    <table>${rowsHtml}</table>
    <p style="margin-top:14px">
      <span class="badge">${escapeHtml(t("receipt.paymentStatus"))}: ${escapeHtml(paymentLabel)}</span>
    </p>
    <p class="foot">${escapeHtml(t("receipt.demoNote"))}</p>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `NabhaCure-Receipt-${data.trackingId}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <div className="card">
        <div className="text-center">
          <div className="icon-badge" style={{ margin: "0 auto 10px" }}>
            <ReceiptIcon size={26} />
          </div>
          <h2 style={{ marginBottom: "4px" }}>{t("receipt.title")}</h2>
          <p className="text-muted" style={{ fontSize: "0.9rem" }}>{t("receipt.subtitle")}</p>
        </div>

        <div
          style={{
            background: "#E4F3EF",
            border: "1px dashed var(--primary, #0E7C66)",
            borderRadius: "10px",
            padding: "12px 16px",
            margin: "16px 0",
            textAlign: "center",
          }}
        >
          <div className="text-muted" style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>
            {t("receipt.trackingId")}
          </div>
          <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "var(--primary, #0E7C66)", letterSpacing: "1px" }}>
            {data.trackingId}
          </div>
        </div>

        <div>
          {rows.map(([k, v]) => (
            <div key={k} className="d-flex" style={{ justifyContent: "space-between", gap: "12px", padding: "8px 0", borderBottom: "1px solid var(--border, #eee)" }}>
              <span className="text-muted">{k}</span>
              <span style={{ fontWeight: 600, textAlign: "right" }}>{v}</span>
            </div>
          ))}
        </div>

        <p style={{ marginTop: "14px" }}>
          <span className={`badge ${data.paymentStatus === "pending" ? "badge-medium" : "badge-low"}`}>
            {t("receipt.paymentStatus")}: {paymentLabel}
          </span>
        </p>

        {justPaid && (
          <div className="alert alert-success mt-1" role="status">
            <CheckCircle size={16} /> <span>{t("receipt.paySuccess")}</span>
          </div>
        )}

        {data.paymentStatus === "pending" && (data.amount ?? 0) > 0 && (
          <div className="mt-2">
            {isAuthenticated ? (
              <>
                <button className="btn btn-primary btn-block" onClick={handlePay} disabled={paying}>
                  {paying ? t("receipt.paying") : `${t("receipt.payNow")} — ₹${data.amount}`}
                </button>
                <p className="text-muted d-flex align-center gap-1" style={{ fontSize: "0.8rem", marginTop: "8px" }}>
                  <Shield size={14} /> {t("receipt.securePayment")}
                </p>
              </>
            ) : (
              <p className="text-muted" style={{ fontSize: "0.85rem" }}>{t("receipt.payLogin")}</p>
            )}
            {payError && (
              <div className="alert alert-warning mt-1" role="alert">
                <AlertTriangle size={16} /> <span>{payError}</span>
              </div>
            )}
          </div>
        )}

        <Disclaimer>{t("receipt.demoNote")}</Disclaimer>

        <div className="d-flex gap-2 flex-wrap mt-2">
          <button className="btn btn-primary" onClick={downloadReceipt}>
            <Download size={16} /> {t("receipt.download")}
          </button>
          <button className="btn btn-outline" onClick={() => window.print()}>
            <Printer size={16} /> {t("receipt.print")}
          </button>
          <Link to={`/track?id=${encodeURIComponent(data.trackingId)}`} className="btn btn-ghost">
            {t("receipt.track")} <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
