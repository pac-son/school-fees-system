import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import nodemailer from "nodemailer";

const prisma = new PrismaClient();

// Configure the SMTP Email Dispatcher [cite: 83]
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com", // You can change this to any SMTP provider later
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER || "test@gmail.com",
    pass: process.env.EMAIL_PASS || "testpassword",
  },
});

export async function GET(request: Request) {
  // Security: In production, you would check for a secret cron key here
  
  const REMINDER_WINDOW_DAYS = 7; // e.g., remind them 7 days before due date
  let processedCount = 0;
  let sentCount = 0;

  try {
    // 1. Fetch all active Fee Invoices that are NOT fully paid
    const activeInvoices = await prisma.feeInvoice.findMany({
      where: {
        status: { not: "PAID" },
      },
      include: {
        student: {
          include: {
            parent: true,
          },
        },
      },
    });

    const currentSystemDate = new Date();

    for (const feeRecord of activeInvoices) {
      processedCount++;
      const parent = feeRecord.student.parent;

      // Step 1: Validate Fee Record Settlement Status [cite: 62]
      if (feeRecord.totalAmount <= feeRecord.amountPaid) {
        continue; // Skip, already settled
      }

      // Step 2: Compute Days Remaining Until Due Date [cite: 65]
      const dueDate = new Date(feeRecord.dueDate);
      const timeDiff = dueDate.getTime() - currentSystemDate.getTime();
      const daysRemaining = Math.ceil(timeDiff / (1000 * 3600 * 24));

      // Step 3: Evaluate Deterministic Reminder Trigger Conditions [cite: 66]
      let isReminderTriggered = false;
      let reminderType = "";

      if (daysRemaining <= 0) {
        isReminderTriggered = true;
        reminderType = "OVERDUE"; // [cite: 71]
      } else if (daysRemaining <= REMINDER_WINDOW_DAYS) {
        isReminderTriggered = true;
        reminderType = "UPCOMING_DUE"; // [cite: 74]
      }

      // Step 4: Conditional Dispatch Branching [cite: 76]
      if (isReminderTriggered) {
        let dispatchStatus = "FAILED";
        let errorMessage = "";

        if (!parent.email || parent.email.length === 0) {
          // Log missing email [cite: 77]
          errorMessage = "Missing guardian email";
        } else {
          // Compose and Send Email [cite: 81, 83]
          try {
            const amountOwed = feeRecord.totalAmount - feeRecord.amountPaid;
            const subject = reminderType === "OVERDUE" ? "URGENT: Overdue School Fees" : "Reminder: Upcoming School Fees";
            const messageText = `Dear ${parent.name},\n\nThis is a friendly reminder that the fees for ${feeRecord.student.firstName} ${feeRecord.student.lastName} (Amount: ₦${amountOwed}) is ${reminderType === "OVERDUE" ? "currently OVERDUE" : `due in ${daysRemaining} days`}.\n\nPlease arrange for payment as soon as possible.`;

            // Note: In development, this will fail unless you provide real SMTP credentials in your .env
            // We will wrap it in a try-catch so the system doesn't crash during testing.
            console.log(`[DEV MODE] Simulating email to ${parent.email}: ${subject}`);
            
            // Uncomment the line below when you have real SMTP credentials
            await transporter.sendMail({ from: '"School Admin" <emmanuel.koki4@gmail.com>', to: parent.email, subject, text: messageText });
            
            dispatchStatus = "SUCCESS"; // [cite: 84]
            sentCount++;
          } catch (error: any) {
            errorMessage = error.message;
            console.error("Nodemailer Error:", errorMessage);
          }
        }

        // Step 5: Persist Notification Audit Trail [cite: 93, 101]
        await prisma.notificationLog.create({
          data: {
            parentId: parent.id,
            message: reminderType === "OVERDUE" ? "Overdue Notice Sent" : "Upcoming Due Notice Sent",
            type: "EMAIL_SMTP", // [cite: 91]
            status: dispatchStatus === "SUCCESS" ? "SENT" : "FAILED",
          },
        });
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: `Cron executed. Processed ${processedCount} records, triggered ${sentCount} reminders.` 
    });

  } catch (error: any) {
    console.error("Cron Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}