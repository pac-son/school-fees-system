import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import { PrismaClient } from "@prisma/client";
import LogoutButton from "@/components/LogoutButton";
import Link from "next/link";

const prisma = new PrismaClient();

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const role = session.user.role;
  const userId = session.user.id;

  // Fetch Parent Data
  let parentStudents: any = [];
  if (role === "PARENT") {
    parentStudents = await prisma.student.findMany({
      where: { parentId: userId },
      include: { feeInvoices: true },
    });
  }

  // Fetch Bursar Data (Basic stats for now)
  let totalExpected = 0;
  if (role === "BURSAR" || role === "ADMIN") {
    const allInvoices = await prisma.feeInvoice.findMany();
    totalExpected = allInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-8 py-4 flex justify-between items-center sticky top-0">
        <div>
          <h1 className="text-xl font-bold text-gray-900">School Fees Portal</h1>
          <p className="text-sm text-gray-500">
            Logged in as: <span className="font-semibold text-blue-600">{session.user.name}</span> ({role})
          </p>
        </div>
        <LogoutButton />
      </nav>

      <main className="max-w-6xl mx-auto p-8">
        
        {/* ======================= */}
        {/* BURSAR / ADMIN VIEW     */}
        {/* ======================= */}
        {(role === "BURSAR" || role === "ADMIN") && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-800">Financial Overview</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h3 className="text-sm font-medium text-gray-500 mb-1">Total Expected Fees</h3>
                <p className="text-3xl font-bold text-gray-900">₦{totalExpected.toLocaleString()}</p>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h3 className="text-sm font-medium text-gray-500 mb-1">Active Students</h3>
                <p className="text-3xl font-bold text-blue-600">Active</p>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h3 className="text-sm font-medium text-gray-500 mb-1">System Status</h3>
                <p className="text-3xl font-bold text-green-600">Online</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mt-8">
              <h3 className="font-bold text-gray-800 mb-4">Quick Actions</h3>
              <div className="flex flex-wrap gap-4">
              <Link href="/dashboard/register-student" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm">
                + Register Student
              </Link>
              <Link href="/dashboard/generate-invoice" className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors text-sm">
                Generate Invoices
              </Link>
              
              {/* NEW LOG PAYMENT BUTTON */}
              <Link href="/dashboard/log-payment" className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm">
                Log Payment
              </Link>

              <Link href="/dashboard/audit-logs" className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors text-sm">
                View Notification Logs
              </Link>
            </div>
            </div>
          </div>
        )}

        {/* ======================= */}
        {/* PARENT VIEW             */}
        {/* ======================= */}
        {role === "PARENT" && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-800">My Wards & Financial Ledger</h2>
            
            {parentStudents.length === 0 ? (
              <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 text-center">
                <p className="text-gray-500">No students linked to your account yet.</p>
              </div>
            ) : (
              parentStudents.map((student: any) => (
                <div key={student.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-6">
                  <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-lg text-gray-900">{student.firstName} {student.lastName}</h3>
                      <p className="text-sm text-gray-500">Admission No: {student.admissionNumber} | Class: {student.classLevel}</p>
                    </div>
                  </div>
                  
                  <div className="p-6">
                    {student.feeInvoices.length === 0 ? (
                      <p className="text-sm text-gray-500 italic">No invoices generated for this student.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b border-gray-200 text-gray-500">
                              <th className="pb-3 font-medium">Term</th>
                              <th className="pb-3 font-medium">Total Fee</th>
                              <th className="pb-3 font-medium">Status</th>
                              <th className="pb-3 font-medium">Due Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {student.feeInvoices.map((invoice: any) => (
                              <tr key={invoice.id} className="border-b border-gray-50 last:border-0">
                                <td className="py-4 text-gray-900 font-medium">{invoice.term} <span className="text-xs text-gray-400 block">{invoice.academicSession}</span></td>
                                <td className="py-4 text-gray-900">₦{invoice.totalAmount.toLocaleString()}</td>
                                <td className="py-4">
                                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                    invoice.status === 'PAID' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                  }`}>
                                    {invoice.status}
                                  </span>
                                </td>
                                <td className="py-4 text-gray-600">{new Date(invoice.dueDate).toLocaleDateString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

      </main>
    </div>
  );
}