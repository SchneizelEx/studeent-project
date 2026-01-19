"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db, storage } from "@/lib/firebase";
import { collection, addDoc, query, where, getDocs, serverTimestamp, orderBy } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { ExamRound, Project } from "@/lib/types";
import { format } from "date-fns";
import { useRouter } from "next/navigation";

export default function ExamRegistrationPage() {
    const { userData, loading } = useAuth();
    const router = useRouter();
    const [rounds, setRounds] = useState<ExamRound[]>([]);
    const [project, setProject] = useState<Project | null>(null);

    const [selectedRoundId, setSelectedRoundId] = useState("");
    const [wordFile, setWordFile] = useState<File | null>(null);
    const [pptFile, setPptFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        if (userData) {
            fetchProject();
            fetchRounds();
        }
    }, [userData]);

    const fetchProject = async () => {
        if (!userData) return;
        try {
            const q = query(collection(db, "projects"), where("studentIds", "array-contains", userData.uid));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                setProject({ id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() } as Project);
            }
        } catch (error) {
            console.error("Error fetching project:", error);
        }
    };

    const fetchRounds = async () => {
        try {
            // Query only open rounds
            // Filter by user's level if possible, but let's show all open rounds.
            const q = query(collection(db, "exam_rounds"), where("isOpen", "==", true));
            const querySnapshot = await getDocs(q);
            const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as ExamRound[];
            setRounds(data);
        } catch (error) {
            console.error("Error fetching rounds:", error);
        }
    };

    const handleRegister = async () => {
        if (!project) {
            alert("You must create a project first.");
            return;
        }
        if (!selectedRoundId || !wordFile || !pptFile) {
            alert("Please select a round and upload both files.");
            return;
        }

        setUploading(true);
        try {
            // 1. Upload Files
            const wordRef = ref(storage, `exams/${project.id}/${selectedRoundId}/word_${wordFile.name}`);
            const pptRef = ref(storage, `exams/${project.id}/${selectedRoundId}/ppt_${pptFile.name}`);

            await uploadBytes(wordRef, wordFile);
            await uploadBytes(pptRef, pptFile);

            const wordUrl = await getDownloadURL(wordRef);
            const pptUrl = await getDownloadURL(pptRef);

            // 2. Create Exam Request
            await addDoc(collection(db, "exam_requests"), {
                projectId: project.id,
                examRoundId: selectedRoundId,
                studentId: userData!.uid,
                advisorApproved: "PENDING",
                files: {
                    wordUrl,
                    pptUrl,
                },
                status: "PENDING_ADVISOR",
                submittedAt: serverTimestamp(),
            });

            alert("Exam request submitted successfully!");
            router.push("/student");

        } catch (error) {
            console.error("Error submitting exam:", error);
            alert("Failed to submit exam.");
        } finally {
            setUploading(false);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (!userData) return <div>Access Denied</div>;

    if (!project) {
        return (
            <div className="p-8"><p>You need a project to register for exams.</p><Button onClick={() => router.push("/student/project")}>Go to Project</Button></div>
        )
    }

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold mb-6">Register for Exam</h1>
            <Card className="max-w-xl">
                <CardHeader><CardTitle>Exam Details</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label>Select Exam Round</Label>
                        <Select value={selectedRoundId} onValueChange={setSelectedRoundId}>
                            <SelectTrigger>
                                <SelectValue placeholder="Choose a round" />
                            </SelectTrigger>
                            <SelectContent>
                                {rounds.map(r => (
                                    <SelectItem key={r.id} value={r.id}>
                                        {r.roundName} ({r.type}) - {r.academicYear}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Upload Word Document</Label>
                        <Input type="file" accept=".doc,.docx,.pdf" onChange={e => setWordFile(e.target.files?.[0] || null)} />
                    </div>

                    <div className="space-y-2">
                        <Label>Upload PowerPoint Presentation</Label>
                        <Input type="file" accept=".ppt,.pptx,.pdf" onChange={e => setPptFile(e.target.files?.[0] || null)} />
                    </div>

                    <Button onClick={handleRegister} disabled={uploading} className="w-full">
                        {uploading ? "Uploading..." : "Submit Registration"}
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
