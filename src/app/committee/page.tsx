"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { auth, db } from "@/lib/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { ExamRequest, Project } from "@/lib/types";

export default function CommitteeDashboard() {
    const { userData, loading, hasRole } = useAuth();
    const router = useRouter();
    const [tasks, setTasks] = useState<{ id: string, projectTitle: string, status: string }[]>([]);

    useEffect(() => {
        if (userData) fetchTasks();
    }, [userData]);

    const fetchTasks = async () => {
        // Fetch requests where status == READY_FOR_COMMITTEE
        // In real app, might assign specific committee members. 
        // Here, any committee can grade any READY project.
        try {
            const q = query(collection(db, "exam_requests"), where("status", "==", "READY_FOR_COMMITTEE"));
            const snapshot = await getDocs(q);

            const loadedTasks = [];
            for (const d of snapshot.docs) {
                const data = d.data() as ExamRequest;
                // Get Project Title
                // Could optimize by caching
                const projSnap = await getDoc(doc(db, "projects", data.projectId));
                const projTitle = projSnap.exists() ? (projSnap.data() as Project).title : "Unknown Project";

                loadedTasks.push({
                    id: d.id,
                    projectTitle: projTitle,
                    status: data.status
                });
            }
            setTasks(loadedTasks);
        } catch (error) {
            console.error("Error fetching tasks:", error);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (!hasRole("COMMITTEE")) return <div>Access Denied. Committee only.</div>;

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Committee Dashboard</h1>
                <Button onClick={() => { signOut(auth); router.push("/login"); }} variant="outline">Logout</Button>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-xl font-semibold mb-4">Projects to Grade</h2>
                {tasks.length === 0 ? (
                    <p className="text-gray-500">No projects ready for grading.</p>
                ) : (
                    <div className="space-y-4">
                        {tasks.map(task => (
                            <div key={task.id} className="flex justify-between items-center border p-4 rounded">
                                <div>
                                    <h3 className="font-bold">{task.projectTitle}</h3>
                                    <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">Ready for Grading</span>
                                </div>
                                <Button onClick={() => router.push(`/committee/grading/${task.id}`)}>Grade</Button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
