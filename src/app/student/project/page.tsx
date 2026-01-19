"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea"; // Need to install textarea or use Input
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { db } from "@/lib/firebase";
import { collection, addDoc, query, where, getDocs, doc, updateDoc, arrayUnion, serverTimestamp } from "firebase/firestore";
import { Project } from "@/lib/types";

export default function ProjectPage() {
    const { userData, loading } = useAuth();
    const [project, setProject] = useState<Project | null>(null);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [newMemberId, setNewMemberId] = useState("");
    const [advisorId, setAdvisorId] = useState("");

    useEffect(() => {
        if (userData?.uid) {
            fetchProject();
        }
    }, [userData]);

    const fetchProject = async () => {
        // Check if user is in any project
        if (!userData) return;
        try {
            // Improve query to check array-contains
            const q = query(collection(db, "projects"), where("studentIds", "array-contains", userData.uid));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                setProject({ id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() } as Project);
            } else {
                setProject(null);
            }
        } catch (error) {
            console.error("Error fetching project:", error);
        }
    };

    const handleCreateProject = async () => {
        if (!title || !userData) return;
        try {
            await addDoc(collection(db, "projects"), {
                title,
                description,
                studentIds: [userData.uid],
                major: userData.studentDetails?.major || "Unknown",
                academicYear: userData.studentDetails?.year || "2567",
                status: "PROPOSED",
                advisorId: advisorId || "", // Should select from Advisor list
                createdAt: serverTimestamp(),
            });
            fetchProject();
        } catch (error) {
            console.error("Error creating project:", error);
        }
    };

    const handleAddMember = async () => {
        if (!project || !newMemberId) return;
        if (project.studentIds.length >= 5) {
            alert("Max 5 students allowed.");
            return;
        }

        try {
            // Find user by Student ID (assuming storing studentId in studentDetails)
            // This is tricky if we store studentId in a specific field. 
            // For now, assume adding by UID or implementing a lookup function.
            // Let's assume input is UID for MVP, or we Query users where studentId == newMemberId
            // NOTE: User said "Student must register... ID...". 
            // Let's query by studentDetails.studentId

            // But query inside nested map in Firestore needs dot notation and index.
            // "studentDetails.studentId"

            /*
              const usersRef = collection(db, "users");
              const q = query(usersRef, where("studentDetails.studentId", "==", newMemberId));
              const snapshot = await getDocs(q);
              if (snapshot.empty) { alert("Student not found"); return; }
              const memberUid = snapshot.docs[0].id;
            */

            // Simulating simply passing UID for now or I need to index it.
            // I'll assume users enter UID for now to simplify, OR implement Lookup.
            // I'll implement lookup by ID.

            // Requires index? collection "users".
            // Let's try.

            const q = query(collection(db, "users"), where("studentDetails.studentId", "==", newMemberId));
            const snapshot = await getDocs(q);

            if (snapshot.empty) {
                alert("Student ID not found.");
                return;
            }

            const memberUid = snapshot.docs[0].id;
            if (project.studentIds.includes(memberUid)) {
                alert("Already a member.");
                return;
            }

            await updateDoc(doc(db, "projects", project.id), {
                studentIds: arrayUnion(memberUid)
            });
            setNewMemberId("");
            fetchProject();
        } catch (error) {
            console.error("Error adding member:", error);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (!userData) return <div>Access Denied</div>;

    if (!project) {
        return (
            <div className="p-8">
                <h1 className="text-2xl font-bold mb-6">Create Project</h1>
                <Card className="max-w-xl">
                    <CardHeader><CardTitle>Project Details</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Project Title</Label>
                            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Smart Farm IoT" />
                        </div>
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Project description..." />
                        </div>
                        <div className="space-y-2">
                            <Label>Advisor (Optional for now)</Label>
                            <Input value={advisorId} onChange={e => setAdvisorId(e.target.value)} placeholder="Advisor UID" />
                        </div>
                        <Button onClick={handleCreateProject}>Create Project</Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold mb-6">My Project</h1>
            <Card>
                <CardHeader>
                    <CardTitle>{project.title}</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="mb-4">{project.description}</p>
                    <p className="mb-4 text-sm text-gray-500">Status: {project.status}</p>

                    <h3 className="font-semibold mb-2">Members ({project.studentIds.length}/5)</h3>
                    <ul className="list-disc pl-5 mb-4">
                        {project.studentIds.map(uid => <li key={uid}>{uid}</li>)}
                    </ul>

                    <div className="flex gap-2 items-center">
                        <Input
                            value={newMemberId}
                            onChange={e => setNewMemberId(e.target.value)}
                            placeholder="Add Student ID"
                            className="max-w-xs"
                        />
                        <Button onClick={handleAddMember} variant="outline">Add Member</Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
