import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(request) {
  try {
    const { to, subject, html } = await request.json();

    if (!to) {
       return NextResponse.json({ success: false, error: 'Recipient email is required.' }, { status: 400 });
    }

    let transporter;
    let isTestAccount = false;
    
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      transporter = nodemailer.createTransport({
        service: 'gmail', // Standard fallback, can be configured further
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      isTestAccount = true;
      // Generate test SMTP service account from ethereal.email
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    }

    const info = await transporter.sendMail({
      from: process.env.SMTP_USER ? `"Antigravity Workflow" <${process.env.SMTP_USER}>` : '"Antigravity Workflow" <system@antigravity-clinical.local>',
      to,
      subject: subject || 'Antigravity Automated Notification',
      html: html || '<p>Automated message triggered from clinical dashboard workflow.</p>',
    });

    // Preview URL generation using Ethereal (only if using test account)
    const previewUrl = isTestAccount ? nodemailer.getTestMessageUrl(info) : null;

    return NextResponse.json({ 
        success: true, 
        messageId: info.messageId, 
        previewUrl 
    });

  } catch (error) {
    console.error("Mail routing Error:", error);
    return NextResponse.json({ success: false, error: "Failed to send email." }, { status: 500 });
  }
}
