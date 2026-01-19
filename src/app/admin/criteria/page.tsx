"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ScoringCriteria } from "@/lib/types";

export default function CriteriaPage() {
    const { hasRole, loading } = useAuth();
    const [criteriaList, setCriteriaList] = useState<ScoringCriteria[]>([]);

    const [title, setTitle] = useState("");
    const [maxScore, setMaxScore] = useState("");
    const [type, setType] = useState<"3-CH" | "5-CH">("3-CH");

    useEffect(() => {
        fetchCriteria();
    }, []);

    const fetchCriteria = async () => {
        try {
            const q = query(collection(db, "scoring_criteria"));
            const querySnapshot = await getDocs(q);
            const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as ScoringCriteria[];
            setCriteriaList(data);
        } catch (error) {
            console.error("Error fetching criteria:", error);
        }
    };

    const handleCreate = async () => {
        if (!title || !maxScore) return;

        try {
            await addDoc(collection(db, "scoring_criteria"), {
                title,
                maxScore: Number(maxScore),
                type,
            });
            setTitle("");
            setMaxScore("");
            fetchCriteria();
        } catch (error) {
            console.error("Error adding criteria:", error);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure?")) return;
        try {
            await deleteDoc(doc(db, "scoring_criteria", id));
            fetchCriteria();
        } catch (error) {
            console.error("Error deleting criteria:", error);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (!hasRole("ADMIN")) return <div>Access Denied</div>;

    const filteredCriteria = (t: "3-CH" | "5-CH") => criteriaList.filter(c => c.type === t);

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold mb-6">Manage Scoring Criteria</h1>

            <div className="bg-white p-6 rounded shadow mb-8">
                <h2 className="text-lg font-semibold mb-4">Add New Criteria</h2>
                <div className="flex gap-4 items-end">
                    <div className="grid gap-2 flex-1">
                        <Label>Title</Label>
                        <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Presentation Skills" />
                    </div>
                    <div className="grid gap-2 w-32">
                        <Label>Max Score</Label>
                        <Input type="number" value={maxScore} onChange={e => setMaxScore(e.target.value)} placeholder="10" />
                    </div>
                    <div className="grid gap-2 w-40">
                        <Label>Type</Label>
                        <Select value={type} onValueChange={(v: any) => setType(v)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="3-CH">3 Chapter</SelectItem>
                                <SelectItem value="5-CH">5 Chapter</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <Button onClick={handleCreate}>Add</Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                    <h2 className="text-xl font-bold mb-4">3-Chapter Exam Criteria</h2>
                    <div className="space-y-4">
                        {filteredCriteria("3-CH").map(c => (
                            <div key={c.id} className="flex justify-between items-center p-3 border rounded bg-white">
                                <div>
                                    <p className="font-semibold">{c.title}</p>
                                    <p className="text-sm text-gray-500">Max Score: {c.maxScore}</p>
                                </div>
                                <Button variant="destructive" size="sm" onClick={() => handleDelete(c.id)}>Delete</Button>
                            </div>
                        ))}
                    </div>
                </div>

                <div>
                    <h2 className="text-xl font-bold mb-4">5-Chapter Exam Criteria</h2>
                    <div className="space-y-4">
                        {filteredCriteria("5-CH").map(c => (
                            <div key={c.id} className="flex justify-between items-center p-3 border rounded bg-white">
                                <div>
                                    <p className="font-semibold">{c.title}</p>
                                    <p className="text-sm text-gray-500">Max Score: {c.maxScore}</p>
                                </div>
                                <Button variant="destructive" size="sm" onClick={() => handleDelete(c.id)}>Delete</Button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
