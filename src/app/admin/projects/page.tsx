"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { collection, query, getDocs, doc, updateDoc, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function AdminProjectsPage() {
    const { hasRole, loading } = useAuth();
    const [projects, setProjects] = useState<Project[]>([]);

    useEffect(() => {
        fetchProjects();
    }, []);

    const fetchProjects = async () => {
        try {
            const q = query(collection(db, "projects"), orderBy("createdAt", "desc"));
            const snapshot = await getDocs(q);
            setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Project[]);
        } catch (error) {
            console.error("Error fetching projects:", error);
        }
    };

    const updateStatus = async (id: string, newStatus: any) => {
        try {
            await updateDoc(doc(db, "projects", id), {
                status: newStatus
            });
            fetchProjects();
        } catch (error) {
            console.error("Error updating status:", error);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (!hasRole("ADMIN")) return <div>Access Denied</div>;

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold mb-6">Manage Projects</h1>
            <div className="bg-white rounded shadow overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-100 border-b">
                            <th className="p-4">Title</th>
                            <th className="p-4">Status</th>
                            <th className="p-4">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {projects.map(p => (
                            <tr key={p.id} className="border-b hover:bg-gray-50">
                                <td className="p-4">
                                    <div className="font-semibold">{p.title}</div>
                                    <div className="text-sm text-gray-500">{p.major} ({p.academicYear})</div>
                                    <div className="text-xs text-gray-400">ID: {p.id}</div>
                                </td>
                                <td className="p-4">
                                    <span className={cn(
                                        "px-2 py-1 rounded text-xs font-bold",
                                        p.status === "COMPLETED" ? "bg-green-100 text-green-800" :
                                            p.status === "PROPOSED" ? "bg-yellow-100 text-yellow-800" : "bg-gray-100"
                                    )}>
                                        {p.status}
                                    </span>
                                </td>
                                <td className="p-4">
                                    <Select value={p.status} onValueChange={(val) => updateStatus(p.id, val)}>
                                        <SelectTrigger className="w-[180px]">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="PROPOSED">PROPOSED</SelectItem>
                                            <SelectItem value="Exam 3-CH Passed">Exam 3-CH Passed</SelectItem>
                                            <SelectItem value="Exam 5-CH Passed">Exam 5-CH Passed</SelectItem>
                                            <SelectItem value="COMPLETED">COMPLETED</SelectItem>
                                            <SelectItem value="REJECTED">REJECTED</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
