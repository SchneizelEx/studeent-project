"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { auth, db } from "@/lib/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { collection, query, where, getDocs, doc, updateDoc, getDoc } from "firebase/firestore";
import { ExamRequest, Project } from "@/lib/types";

export default function AdvisorDashboard() {
    const { userData, loading, hasRole } = useAuth();
    const router = useRouter();
    const [requests, setRequests] = useState<(ExamRequest & { projectTitle: string, studentNames: string[] })[]>([]);

    useEffect(() => {
        if (userData) fetchRequests();
    }, [userData]);

    const fetchRequests = async () => {
        if (!userData) return;
        try {
            // 1. Get Projects advised by this user
            // Note: AdvisorId in Project is assumed to be UID or Email? Plan said UID.
            // If Advisor ID is not set correctly in project, this fails.
            // For demo, we might just query all PENDING requests if we want to test easily, 
            // but let's try to be correct: query projects where advisorId == userData.uid

            const projectsQuery = query(collection(db, "projects"), where("advisorId", "==", userData.uid));
            const projectSnaps = await getDocs(projectsQuery);
            const projectIds = projectSnaps.docs.map(d => d.id);
            const projectMap = new Map(projectSnaps.docs.map(d => [d.id, d.data() as Project]));

            if (projectIds.length === 0) {
                setRequests([]);
                return;
            }

            // 2. Get Requests for these projects
            // Firestore 'in' query supports up to 10 items. If more, need to batch or client filter.
            // For MVP, if projectIds > 10, just query all PENDING and filter client side.

            const requestQuery = query(collection(db, "exam_requests"), where("advisorApproved", "==", "PENDING"));
            const requestSnaps = await getDocs(requestQuery);

            const pending: any[] = [];
            for (const reqDoc of requestSnaps.docs) {
                const data = reqDoc.data() as ExamRequest;
                if (projectIds.includes(data.projectId)) {
                    const proj = projectMap.get(data.projectId);
                    // Fetch student names if needed, or just show ID
                    pending.push({
                        ...data,
                        id: reqDoc.id,
                        projectTitle: proj?.title || "Unknown",
                        studentNames: proj?.studentIds || []
                    });
                }
            }
            setRequests(pending);

        } catch (error) {
            console.error("Error fetching requests:", error);
        }
    };

    const handleApprove = async (reqId: string) => {
        try {
            await updateDoc(doc(db, "exam_requests", reqId), {
                advisorApproved: "APPROVED",
                status: "READY_FOR_COMMITTEE"
            });
            fetchRequests(); // Refresh
        } catch (error) {
            console.error("Error approving:", error);
        }
    };

    const handleReject = async (reqId: string) => {
        if (!confirm("Reject this request?")) return;
        try {
            await updateDoc(doc(db, "exam_requests", reqId), {
                advisorApproved: "REJECTED",
                status: "REJECTED"
            }); // Or status REJECTED
            fetchRequests();
        } catch (error) {
            console.error("Error rejecting:", error);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (!hasRole("ADVISOR")) return <div>Access Denied. Advisor only.</div>;

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Advisor Dashboard</h1>
                <Button onClick={() => { signOut(auth); router.push("/login"); }} variant="outline">Logout</Button>
            </div>

            <div className="bg-white p-6 rounded-lg shadow mb-6">
                <h2 className="text-xl font-semibold mb-4">Pending Exam Requests ({requests.length})</h2>
                {requests.length === 0 ? (
                    <p className="text-gray-500">No pending requests.</p>
                ) : (
                    <div className="space-y-4">
                        {requests.map(req => (
                            <div key={req.id} className="border p-4 rounded flex justify-between items-start">
                                <div>
                                    <h3 className="font-bold text-lg">{req.projectTitle}</h3>
                                    <p className="text-sm">Students: {req.studentNames.join(", ")}</p>
                                    <div className="flex gap-2 text-sm text-blue-600 mt-1">
                                        <a href={req.files.wordUrl} target="_blank" rel="noopener noreferrer" className="underline">View Word</a>
                                        <a href={req.files.pptUrl} target="_blank" rel="noopener noreferrer" className="underline">View PPT</a>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <Button onClick={() => handleApprove(req.id)} className="bg-green-600 hover:bg-green-700">Approve</Button>
                                    <Button onClick={() => handleReject(req.id)} variant="destructive">Reject</Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-xl font-semibold mb-4">My Advisees</h2>
                <p className="text-gray-500">List of active projects coming soon.</p>
            </div>
        </div>
    );
}
