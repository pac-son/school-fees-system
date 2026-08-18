import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import { PrismaClient } from "@prisma/client";
import Link from "next/link";

const prisma = new PrismaClient();

export default async function GenerateInvoicePage() {
  // Security Check
  const session = await getServerSession(authOptions);
  if (!session || session.user.role === "PARENT") {
    redirect("/dashboard");
  }

  // Fetch all students to populate the dropdown
  const students = await prisma.student.findMany({
    orderBy: { lastName: 'asc' }
  });

  // Server Action to save the invoice
  async function createInvoice(formData: FormData) {
    "use server";
    
    const studentId = formData.get("studentId") as string;
    const term = formData.get("term") as string;
    const academicSession = formData.get("academicSession") as string;
    const totalAmount = parseFloat(formData.get("totalAmount") as string);
    const dueDate = new Date(formData.get("dueDate") as string);

    await prisma.feeInvoice.create({
      data: {
        studentId,
        term,
        academicSession,
        totalAmount,
        amountPaid: 0,
        status: "PENDING",
        dueDate,
      },
    });

    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Generate Fee Invoice</h1>
          <Link href="/dashboard" className="text-blue-600 hover:underline text-sm font-medium">
            &larr; Back to Dashboard
          </Link>
        </div>

        <form action={createInvoice} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Student</label>
            <select name="studentId" required className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="">-- Choose a Student --</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.lastName} {student.firstName} ({student.admissionNumber})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Term</label>
              <select name="term" required className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="First Term">First Term</option>
                <option value="Second Term">Second Term</option>
                <option value="Third Term">Third Term</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Academic Session</label>
              <input type="text" name="academicSession" required defaultValue="2026/2027" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total Fee Amount (₦)</label>
              <input type="number" name="totalAmount" required min="0" step="0.01" placeholder="50000" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Due Date</label>
              <input type="date" name="dueDate" required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>

          <button type="submit" className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-colors mt-4">
            Generate Invoice &rarr;
          </button>
        </form>

      </div>
    </div>
  );
}