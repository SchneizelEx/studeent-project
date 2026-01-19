"use client";

import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { signOut } from "firebase/auth";

export default function StudentDashboard() {
    const { userData, loading } = useAuth();
    const router = useRouter();

    if (loading) return <div>Loading...</div>;
    if (!userData) return <div>Access Denied</div>;

    const handleLogout = async () => {
        await signOut(auth);
        router.push("/login");
    };

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Student Dashboard</h1>
                <Button onClick={handleLogout} variant="outline">Logout</Button>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
                <p>Welcome, {userData.displayName}</p>
                <p>Student ID: {userData.studentDetails?.studentId}</p>
                <div className="mt-4">
                    <h2 className="text-xl font-semibold mb-2">My Project</h2>
                    <p className="text-gray-500">Manage your project group and details.</p>
                    <Button className="mt-2" onClick={() => router.push("/student/project")}>Manage Project</Button>
                    <Button variant="outline" className="mt-2 ml-2" onClick={() => router.push("/student/exam")}>Register Exam</Button>
                </div>
            </div>
        </div>
    );
}
