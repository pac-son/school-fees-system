import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import { PrismaClient } from "@prisma/client";
import Link from "next/link";

const prisma = new PrismaClient();

export default async function RegisterStudentPage() {
  // 1. Security Check: Kick out anyone who isn't an Admin or Bursar
  const session = await getServerSession(authOptions);
  if (!session || session.user.role === "PARENT") {
    redirect("/dashboard");
  }

  // 2. Fetch all parents from the database to populate the dropdown menu
  const parents = await prisma.user.findMany({
    where: { role: "PARENT" },
  });

  // 3. Next.js Server Action: This runs securely on the backend when the form is submitted
  async function createStudent(formData: FormData) {
    "use server";
    
    const firstName = formData.get("firstName") as string;
    const lastName = formData.get("lastName") as string;
    const admissionNumber = formData.get("admissionNumber") as string;
    const classLevel = formData.get("classLevel") as string;
    const parentId = formData.get("parentId") as string;

    // Count how many students exist to get the next number
    const studentCount = await prisma.student.count();
    const currentYear = new Date().getFullYear();
    const nextNumber = String(studentCount + 1).padStart(3, '0'); // Turns "1" into "001"
    
    const autoAdmissionNumber = `KHA-${currentYear}-${nextNumber}`; // e.g. KHA-2026-001

    await prisma.student.create({
      data: {
        firstName,
        lastName,
        admissionNumber: autoAdmissionNumber, // Insert the auto-generated ID
        classLevel,
        parentId,
      },
    });

    // Send the Bursar back to the dashboard after successful registration
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Register New Student</h1>
          <Link href="/dashboard" className="text-blue-600 hover:underline text-sm font-medium">
            &larr; Back to Dashboard
          </Link>
        </div>

        <form action={createStudent} className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
              <input type="text" name="firstName" required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
              <input type="text" name="lastName" required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Admission Number</label>
              <input type="text" name="admissionNumber" required placeholder="e.g. 2026/001" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Class Level</label>
              <select name="classLevel" required className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">Select a Class</option>
                <option value="JSS1">JSS 1</option>
                <option value="JSS2">JSS 2</option>
                <option value="JSS3">JSS 3</option>
                <option value="SS1">SS 1</option>
                <option value="SS2">SS 2</option>
                <option value="SS3">SS 3</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Link to Parent Account</label>
            <select name="parentId" required className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="">Select a Parent</option>
              {parents.map((parent) => (
                <option key={parent.id} value={parent.id}>
                  {parent.name} ({parent.phone})
                </option>
              ))}
            </select>
            {parents.length === 0 && (
              <p className="text-red-500 text-xs mt-2 font-medium">⚠️ No parent accounts found in the database. You must create a Parent before registering a student.</p>
            )}
          </div>

          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors mt-4">
            Register Student &rarr;
          </button>
        </form>

      </div>
    </div>
  );
}