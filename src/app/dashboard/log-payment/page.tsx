import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import { PrismaClient } from "@prisma/client";
import Link from "next/link";

const prisma = new PrismaClient();

export default async function LogPaymentPage() {
  // Security Check: Only Bursar/Admin
  const session = await getServerSession(authOptions);
  if (!session || session.user.role === "PARENT") {
    redirect("/dashboard");
  }

  // Fetch all pending or partial invoices
  const openInvoices = await prisma.feeInvoice.findMany({
    where: {
      status: { not: "PAID" },
    },
    include: {
      student: true,
    },
    orderBy: { dueDate: "asc" }
  });

  // Server Action to process the payment
  async function processPayment(formData: FormData) {
    "use server";
    
    const invoiceId = formData.get("invoiceId") as string;
    const paymentAmount = parseFloat(formData.get("paymentAmount") as string);

    // 1. Fetch the current invoice to calculate the new total
    const currentInvoice = await prisma.feeInvoice.findUnique({
      where: { id: invoiceId }
    });

    if (!currentInvoice) throw new Error("Invoice not found");

    const newAmountPaid = currentInvoice.amountPaid + paymentAmount;
    
    // 2. Determine if it is fully paid or just a partial payment
    const newStatus = newAmountPaid >= currentInvoice.totalAmount ? "PAID" : "PARTIAL";

    // 3. Update the database
    await prisma.feeInvoice.update({
      where: { id: invoiceId },
      data: {
        amountPaid: newAmountPaid,
        status: newStatus,
      }
    });

    // 4. Send the Bursar straight to the printable receipt!
    redirect(`/dashboard/receipt/${invoiceId}`);
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Log a Payment</h1>
          <Link href="/dashboard" className="text-blue-600 hover:underline text-sm font-medium">
            &larr; Back to Dashboard
          </Link>
        </div>

        {openInvoices.length === 0 ? (
          <div className="text-center p-6 bg-green-50 rounded-lg text-green-700">
            All current invoices have been fully paid! 🎉
          </div>
        ) : (
          <form action={processPayment} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Pending Invoice</label>
              <select name="invoiceId" required className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">-- Choose an Invoice --</option>
                {openInvoices.map((invoice) => (
                  <option key={invoice.id} value={invoice.id}>
                    {invoice.student.lastName} {invoice.student.firstName} - ₦{(invoice.totalAmount - invoice.amountPaid).toLocaleString()} Owed ({invoice.term})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount Paid Today (₦)</label>
              <input 
                type="number" 
                name="paymentAmount" 
                required 
                min="1" 
                step="0.01" 
                placeholder="e.g. 25000" 
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
              />
            </div>

            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors mt-4">
              Record Payment & Generate Receipt &rarr;
            </button>
          </form>
        )}
      </div>
    </div>
  );
}