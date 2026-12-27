export default async function handler(req, res) {
  // Cấu hình CORS cho phép web trên GitHub Pages gọi trực tiếp
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  let payload = {};
  if (req.method === "GET") {
    payload = { ...(req.query || {}) };
  } else if (req.method === "POST") {
    if (req.body && typeof req.body === "object") {
      payload = req.body;
    } else if (typeof req.body === "string") {
      try {
        payload = JSON.parse(req.body);
      } catch (e) {
        payload = {};
      }
    }
  }

  const action = String(payload.action || "health").trim();

  try {
    // 1. Đo tốc độ trạm (cho QC_ROUTER chọn trạm nhanh nhất)
    if (action === "health") {
      return res.status(200).json({
        ok: true,
        provider: "vercel",
        service: "Quiz Craft API"
      });
    }

    // 2. Gửi Email OTP qua Brevo
    if (action === "sendSupabaseOtp" || action === "sendOtpMail") {
      const email = String(payload.email || "").trim().toLowerCase();
      const code = String(payload.passcode || "").trim();
      const timeStr = String(payload.time || "").trim();

      if (!email || !/^\d{6}$/.test(code)) {
        return res.status(400).json({
          ok: false,
          error: "Email hoặc mã OTP không hợp lệ."
        });
      }

      const apiKey = process.env.BREVO_API_KEY || "";
      const senderEmail = process.env.SENDER_EMAIL || "hosu2k9@gmail.com";
      const brevoEndpoint = "https://api.brevo" + ".com/v3/smtp/email";

      const mailRes = await fetch(brevoEndpoint, {
        method: "POST",
        headers: {
          "accept": "application/json",
          "api-key": apiKey,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          sender: { name: "Quiz Craft", email: senderEmail },
          to: [{ email: email }],
          subject: `[Quiz Craft] Mã xác minh (${code})`,
          htmlContent: `<div style="font-family:Arial;padding:20px;background:#0b1120;color:#fff;border-radius:12px">
            <h2>Mã xác minh Quiz Craft</h2>
            <p>Mã OTP của bạn là: <strong style="font-size:28px;color:#38bdf8;letter-spacing:4px">${code}</strong></p>
            <p style="color:#94a3b8;font-size:13px">Hiệu lực đến ${timeStr} (chỉ dùng 1 lần).</p>
          </div>`
        })
      });

      if (!mailRes.ok) {
        const errText = await mailRes.text();
        throw new Error("Lỗi gửi mail Brevo: " + errText);
      }

      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({
      ok: false,
      error: "Action chưa hỗ trợ: " + action
    });

  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}
