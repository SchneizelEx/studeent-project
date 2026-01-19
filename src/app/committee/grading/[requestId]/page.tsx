"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/firebase";
import { doc, getDoc, collection, query, where, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import { ExamRequest, ExamRound, Project, ScoringCriteria } from "@/lib/types";
import { useRouter } from "next/navigation";

export default function GradingPage({ params }: { params: { requestId: string } }) {
    const { userData, loading, hasRole } = useAuth();
    const router = useRouter();
    const [request, setRequest] = useState<ExamRequest | null>(null);
    const [project, setProject] = useState<Project | null>(null);
    const [round, setRound] = useState<ExamRound | null>(null);
    const [criteria, setCriteria] = useState<ScoringCriteria[]>([]);
    const [scores, setScores] = useState<Record<string, number>>({});
    const [feedback, setFeedback] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (userData && params.requestId) {
            fetchData();
        }
    }, [userData, params.requestId]);

    const fetchData = async () => {
        if (!params.requestId) return;
        try {
            // 1. Fetch Request
            const reqSnap = await getDoc(doc(db, "exam_requests", params.requestId));
            if (!reqSnap.exists()) {
                alert("Request not found");
                return;
            }
            const reqData = { id: reqSnap.id, ...reqSnap.data() } as ExamRequest;
            setRequest(reqData);

            // 2. Fetch Project
            const projSnap = await getDoc(doc(db, "projects", reqData.projectId));
            if (projSnap.exists()) {
                setProject({ id: projSnap.id, ...projSnap.data() } as Project);
            }

            // 3. Fetch Round and Criteria
            const roundSnap = await getDoc(doc(db, "exam_rounds", reqData.examRoundId));
            if (roundSnap.exists()) {
                const roundData = roundSnap.data() as ExamRound;
                setRound(roundData);

                // Fetch Criteria by Type
                const q = query(collection(db, "scoring_criteria"), where("type", "==", roundData.type));
                const critSnaps = await getDocs(q);
                setCriteria(critSnaps.docs.map(d => ({ id: d.id, ...d.data() } as ScoringCriteria)));
            }

        } catch (error) {
            console.error("Error fetching data:", error);
        }
    };

    const handleSubmit = async () => {
        if (!userData || !request) return;
        setSubmitting(true);
        try {
            await addDoc(collection(db, "scores"), {
                examRequestId: request.id,
                committeeId: userData.uid,
                scores,
                feedback,
                gradedAt: serverTimestamp()
            });

            // TODO: Check if 3 committees have graded, then finalize project status?
            // Rule: "At least 3 committee members... Admin defines score..." 
            // Logic for finalizing can be done by Admin or Cloud Function? 
            // For now, just save score.

            alert("Grading submitted!");
            router.push("/committee");
        } catch (error) {
            console.error("Error submitting grade:", error);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (!hasRole("COMMITTEE")) return <div>Access Denied</div>;
    if (!request || !project || !round) return <div>Loading details...</div>;

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold mb-6">Grade Project: {project.title}</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                <Card>
                    <CardHeader><CardTitle>Project Info</CardTitle></CardHeader>
                    <CardContent>
                        <p><strong>Students:</strong> {project.studentIds.join(", ")}</p>
                        <p><strong>Round:</strong> {round.roundName} ({round.type})</p>
                        <div className="flex gap-4 mt-4">
                            <a href={request.files.wordUrl} target="_blank" className="text-blue-600 underline">View Word Doc</a>
                            <a href={request.files.pptUrl} target="_blank" className="text-blue-600 underline">View PPT</a>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Scoring</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        {criteria.map(c => (
                            <div key={c.id} className="flex justify-between items-center bg-gray-50 p-2 rounded">
                                <label className="text-sm font-medium w-2/3">{c.title} (Max: {c.maxScore})</label>
                                <Input
                                    type="number"
                                    max={c.maxScore}
                                    className="w-24"
                                    value={scores[c.id] || ""}
                                    onChange={e => setScores({ ...scores, [c.id]: Number(e.target.value) })}
                                />
                            </div>
                        ))}

                        <div className="mt-4">
                            <Label>Feedback / Suggestions</Label>
                            <Textarea
                                value={feedback}
                                onChange={e => setFeedback(e.target.value)}
                                placeholder="Provide feedback..."
                                className="mt-2"
                            />
                        </div>

                        <Button onClick={handleSubmit} disabled={submitting} className="w-full mt-4">Submit Grades</Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
