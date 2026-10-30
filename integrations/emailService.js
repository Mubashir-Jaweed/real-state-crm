import nodemailer from 'nodemailer';
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST, port: process.env.SMTP_PORT, secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});
export const sendEmail = async ({ to, subject, htmlBody }) => {
  try {
    const info = await transporter.sendMail({ from: process.env.SMTP_USER, to, subject, html: htmlBody });
    return { success: true, messageId: info.messageId };
  } catch (error) { return { success: false, error: error.message }; }
};
