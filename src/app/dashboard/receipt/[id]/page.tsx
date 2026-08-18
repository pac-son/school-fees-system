import { PrismaClient } from "@prisma/client";
import { notFound } from "next/navigation";
import Link from "next/link";
import PrintButton from "@/app/dashboard/receipt/[id]/PrintButton";

const prisma = new PrismaClient();

export default async function ReceiptPage({ params }: { params: { id: string } }) {
  const invoice = await prisma.feeInvoice.findUnique({
    where: { id: params.id },
    include: {
      student: {
        include: { parent: true }
      }
    }
  });

  if (!invoice) return notFound();

  const balanceRemaining = invoice.totalAmount - invoice.amountPaid;

  return (
    <div className="min-h-screen bg-gray-100 p-8 flex flex-col items-center">
      
      {/* Action Bar (Hidden when printing) */}
      <div className="w-full max-w-2xl flex justify-between items-center mb-6 print:hidden">
        <Link href="/dashboard" className="text-gray-600 hover:text-gray-900 font-medium">
          &larr; Back to Dashboard
        </Link>
        <PrintButton />
      </div>

      {/* The Actual Receipt */}
      <div className="bg-white w-full max-w-2xl rounded-sm shadow-lg p-10 print:shadow-none print:p-0">
        <div className="text-center border-b-2 border-gray-200 pb-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 uppercase tracking-widest">Official Receipt</h1>
          <p className="text-gray-500 mt-1">School Fees Management System</p>
          <p className="text-sm font-medium text-gray-400 mt-2">Receipt ID: {invoice.id.slice(-8).toUpperCase()}</p>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Billed To</h3>
            <p className="font-semibold text-gray-900">{invoice.student.parent.name}</p>
            <p className="text-gray-600">Parent of: {invoice.student.firstName} {invoice.student.lastName}</p>
            <p className="text-gray-600">Admission No: {invoice.student.admissionNumber}</p>
          </div>
          <div className="text-right">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Payment Details</h3>
            <p className="text-gray-600">Term: {invoice.term} ({invoice.academicSession})</p>
            <p className="text-gray-600">Status: <span className="font-bold text-gray-900">{invoice.status}</span></p>
          </div>
        </div>

        <table className="w-full text-left mb-8">
          <thead>
            <tr className="border-y-2 border-gray-200">
              <th className="py-3 font-bold text-gray-700">Description</th>
              <th className="py-3 font-bold text-gray-700 text-right">Amount (₦)</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-gray-100">
              <td className="py-4 text-gray-600">Total Expected Fee</td>
              <td className="py-4 text-right text-gray-900">₦{invoice.totalAmount.toLocaleString()}</td>
            </tr>
            <tr className="border-b border-gray-100 bg-green-50">
              <td className="py-4 font-semibold text-green-800 px-2">Total Amount Paid</td>
              <td className="py-4 text-right font-bold text-green-800 px-2">₦{invoice.amountPaid.toLocaleString()}</td>
            </tr>
            <tr>
              <td className="py-4 font-semibold text-red-600">Outstanding Balance</td>
              <td className="py-4 text-right font-bold text-red-600">₦{balanceRemaining.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>

        <div className="text-center mt-12 pt-8 border-t border-gray-200">
          <p className="text-gray-500 italic">Thank you for your prompt payment.</p>
        </div>
      </div>
    </div>
  );
}