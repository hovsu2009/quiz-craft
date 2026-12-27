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
          subject: `[Quiz Craft] ${code} là mã xác minh của bạn`,
          htmlContent: `<div style="margin:0;padding:24px 12px;background-color:#060b19;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:460px;margin:0 auto;background-color:#0f172a;border:1px solid #1e293b;border-radius:16px;overflow:hidden;"><tr><td style="height:4px;background:linear-gradient(90deg,#38bdf8,#818cf8,#38bdf8);"></td></tr><tr><td style="padding:28px 24px;text-align:center;"><div style="display:inline-block;padding:6px 14px;background-color:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.3);border-radius:999px;color:#38bdf8;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:14px;">✦ QUIZ CRAFT SECURITY</div><h2 style="margin:0 0 8px;color:#f8fafc;font-size:20px;font-weight:700;">Mã xác minh tài khoản</h2><p style="margin:0 0 22px;color:#94a3b8;font-size:14px;line-height:1.5;">Chạm hoặc nhấp đúp vào khung bên dưới để bôi đen nhanh mã xác minh của bạn:</p><div style="margin:0 auto 22px;padding:16px 24px;background-color:#020617;border:1.5px dashed #38bdf8;border-radius:12px;display:inline-block;"><span style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:800;color:#38bdf8;letter-spacing:8px;user-select:all;-webkit-user-select:all;-moz-user-select:all;">${code}</span></div><p style="margin:0;color:#64748b;font-size:13px;line-height:1.5;">Mã có hiệu lực đến <strong style="color:#cbd5e1;">${timeStr}</strong> và chỉ sử dụng được <strong style="color:#cbd5e1;">1 lần</strong>.<br>Nếu bạn không yêu cầu mã này, vui lòng bỏ qua email.</p></td></tr><tr><td style="padding:14px 24px;background-color:#090e1d;border-top:1px solid #1e293b;text-align:center;color:#475569;font-size:12px;">Hệ thống tạo đề &amp; luyện thi trực tuyến Quiz Craft</td></tr></table></div>`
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
