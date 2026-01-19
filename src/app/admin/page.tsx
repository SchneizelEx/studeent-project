"use client";

import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { signOut } from "firebase/auth";

export default function AdminDashboard() {
    const { userData, loading, hasRole } = useAuth();
    const router = useRouter();

    if (loading) return <div>Loading...</div>;
    if (!hasRole("ADMIN")) return <div>Access Denied. Admin only.</div>;

    const handleLogout = async () => {
        await signOut(auth);
        router.push("/login");
    };

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Admin Dashboard</h1>
                <Button onClick={handleLogout} variant="destructive">Logout</Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-lg shadow border">
                    <h3 className="font-semibold text-lg">Exam Rounds</h3>
                    <p className="text-sm text-gray-500 mb-4">Manage 3-CH / 5-CH exam schedules</p>
                    <Button variant="secondary" className="w-full" onClick={() => router.push("/admin/rounds")}>Manage Rounds</Button>
                </div>
                <div className="bg-white p-6 rounded-lg shadow border">
                    <h3 className="font-semibold text-lg">Master Data</h3>
                    <p className="text-sm text-gray-500 mb-4">Majors, Years, Users</p>
                    <div className="space-y-2">
                        <Button variant="secondary" className="w-full" onClick={() => router.push("/admin/projects")}>Manage Projects</Button>
                        <Button variant="outline" className="w-full" onClick={() => router.push("/admin/majors")}>Manage Majors</Button>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-lg shadow border">
                    <h3 className="font-semibold text-lg">Scoring Criteria</h3>
                    <p className="text-sm text-gray-500 mb-4">Setup scoring weights</p>
                    <Button variant="secondary" className="w-full" onClick={() => router.push("/admin/criteria")}>Manage Criteria</Button>
                </div>
            </div>
        </div>
    );
}
