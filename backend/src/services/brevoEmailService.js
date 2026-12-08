
export async function sendSignupOtpEmail(email, otp) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || "LocalLens";

  if (!apiKey || !senderEmail) {
    throw new Error("Brevo configuration is missing.");
  }

  const response = await fetch(
    "https://api.brevo.com/v3/smtp/email",
    {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: senderName,
          email: senderEmail,
        },
        to: [{ email }],
        subject: "Your LocalLens verification code",
        htmlContent: `
          <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:30px;color:#202943;">
            <h1 style="color:#202943;">Welcome to LocalLens!</h1>
            <p>Use this code to verify your email address.</p>
            <div style="background:#f8f2e9;padding:22px;text-align:center;border-radius:12px;">
              <h1 style="letter-spacing:10px;color:#c47b36;">${otp}</h1>
            </div>
            <p>This verification code expires in 5 minutes.</p>
            <p>If you did not request this code, ignore this email.</p>
            <p>— Team LocalLens</p>
          </div>
        `,
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Brevo API error: ${errorText}`);
  }

  return true;
}
