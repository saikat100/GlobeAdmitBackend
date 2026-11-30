import nodemailer, { Transporter } from 'nodemailer'
import { config } from '../config/env'
import { logger } from './logger.util'

let transporter: Transporter | null = null

function getTransporter(): Transporter | null {
  if (!config.email.user || !config.email.password) {
    return null
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.port === 465,
      auth: {
        user: config.email.user,
        pass: config.email.password,
      },
    })
  }
  return transporter
}

/**
 * Send a password reset email containing a link back to the frontend's
 * reset-password page. Falls back to logging the link when EMAIL_USER /
 * EMAIL_PASSWORD aren't configured (local development without SMTP set up).
 */
export async function sendPasswordResetEmail(
  to: string,
  name: string,
  resetUrl: string,
): Promise<void> {
  const client = getTransporter()

  if (!client) {
    logger.warn(`EMAIL_USER/EMAIL_PASSWORD not configured — password reset link for ${to}: ${resetUrl}`)
    return
  }

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px;">
      <h2 style="color: #1636ae; margin-bottom: 8px;">Reset your password</h2>
      <p style="color: #334155; font-size: 14px; line-height: 1.6;">
        Hi ${name},<br /><br />
        We received a request to reset the password for your GlobeAdmit account. Select the button below to choose a new password. This link expires in 1 hour.
      </p>
      <div style="margin: 28px 0;">
        <a href="${resetUrl}" style="background: #ff6b14; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: 600; font-size: 14px; display: inline-block;">
          Reset password
        </a>
      </div>
      <p style="color: #64748b; font-size: 12px; line-height: 1.6;">
        If you didn't request this, you can safely ignore this email — your password will not be changed.
        If the button doesn't work, copy and paste this link into your browser:<br />
        <a href="${resetUrl}" style="color: #1636ae; word-break: break-all;">${resetUrl}</a>
      </p>
    </div>
  `

  await client.sendMail({
    from: config.email.from,
    to,
    subject: 'Reset your GlobeAdmit password',
    html,
  })
}
