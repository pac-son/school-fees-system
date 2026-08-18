import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import { PrismaClient } from "@prisma/client";
import Link from "next/link";

const prisma = new PrismaClient();

export default async function AuditLogsPage() {
  const session = await getServerSession(authOptions);

  // Security: Only Admins and Bursars can see the audit log
  if (!session || session.user.role === "PARENT") {
    redirect("/dashboard");
  }

  // Fetch the logs from newest to oldest
  const logs = await prisma.notificationLog.findMany({
    include: {
      parent: true, // Pull in the parent's name and email
    },
    orderBy: {
      sentAt: 'desc'
    }
  });

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-5xl mx-auto bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Notification Audit Log</h1>
            <p className="text-sm text-gray-500 mt-1">Record of all automated reminders dispatched by the system.</p>
          </div>
          <Link href="/dashboard" className="text-blue-600 hover:underline text-sm font-medium">
            &larr; Back to Dashboard
          </Link>
        </div>

        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50">
              <tr className="text-gray-600">
                <th className="px-6 py-4 font-medium">Date & Time</th>
                <th className="px-6 py-4 font-medium">Recipient</th>
                <th className="px-6 py-4 font-medium">Message Type</th>
                <th className="px-6 py-4 font-medium">Channel</th>
                <th className="px-6 py-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    No notifications have been dispatched yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-gray-900">
                      {new Date(log.sentAt).toLocaleDateString()}{" "}
                      <span className="text-gray-400 ml-1">{new Date(log.sentAt).toLocaleTimeString()}</span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-gray-900 font-medium">{log.parent.name}</p>
                      <p className="text-gray-500 text-xs">{log.parent.email}</p>
                    </td>
                    <td className="px-6 py-4 text-gray-700">{log.message}</td>
                    <td className="px-6 py-4 text-gray-500 text-xs font-mono">{log.type}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        log.status === 'SENT' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}