import nodemailer from "nodemailer";

export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type EmailResult =
  | { status: "enviado"; detail: string }
  | { status: "fallido"; detail: string }
  | { status: "omitido"; detail: string };

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  from: string;
  replyTo?: string;
};

/** Lee la configuración SMTP del servidor; devuelve null si está incompleta. */
export function readSmtpConfig(env: NodeJS.ProcessEnv = process.env): SmtpConfig | null {
  const host = env.SMTP_HOST?.trim();
  const user = env.SMTP_USER?.trim();
  const password = env.SMTP_PASSWORD;
  const from = env.SMTP_FROM?.trim() || user;
  if (!host || !user || !password || !from) return null;
  const port = Number(env.SMTP_PORT || 587);
  return {
    host,
    port: Number.isInteger(port) && port > 0 ? port : 587,
    secure: env.SMTP_SECURE ? env.SMTP_SECURE === "true" : port === 465,
    user,
    password,
    from,
    replyTo: env.SMTP_REPLY_TO?.trim() || undefined,
  };
}

export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const config = readSmtpConfig();
  if (!config) {
    return {
      status: "omitido",
      detail: "El envío de correos no está configurado en el servidor (variables SMTP).",
    };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: { user: config.user, pass: config.password },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    await transporter.sendMail({
      from: config.from,
      replyTo: config.replyTo,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    return { status: "enviado", detail: `Correo enviado a ${message.to}.` };
  } catch (error) {
    console.error("No se pudo enviar el correo al cliente.", error);
    return {
      status: "fallido",
      detail: "El servidor de correo rechazó o no respondió el envío.",
    };
  }
}
