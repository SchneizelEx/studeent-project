"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Trash2 } from "lucide-react";

interface Major {
    id: string;
    name: string;
    level: "Vocational" | "High Vocational";
}

export default function MajorsPage() {
    const { hasRole, loading } = useAuth();
    const [majors, setMajors] = useState<Major[]>([]);
    const [newMajor, setNewMajor] = useState("");
    const [selectedLevel, setSelectedLevel] = useState<"Vocational" | "High Vocational">("Vocational");

    useEffect(() => {
        fetchMajors();
    }, []);

    const fetchMajors = async () => {
        try {
            const q = query(collection(db, "majors"), orderBy("name"));
            const snapshot = await getDocs(q);
            setMajors(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Major[]);
        } catch (error) {
            console.error("Error fetching majors:", error);
        }
    };

    const handleAdd = async () => {
        if (!newMajor.trim()) return;
        try {
            await addDoc(collection(db, "majors"), {
                name: newMajor.trim(),
                level: selectedLevel,
                createdAt: serverTimestamp()
            });
            setNewMajor("");
            fetchMajors();
        } catch (error) {
            console.error("Error adding major:", error);
        }
    };

    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`Delete major "${name}"?`)) return;
        try {
            await deleteDoc(doc(db, "majors", id));
            fetchMajors();
        } catch (error) {
            console.error("Error deleting major:", error);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (!hasRole("ADMIN")) return <div>Access Denied</div>;

    const filteredMajors = majors.filter(m => m.level === selectedLevel || (!m.level && selectedLevel === "Vocational"));

    return (
        <div className="p-8 max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold mb-6">Manage Majors</h1>

            {/* Level Tabs */}
            <div className="flex bg-gray-100 p-1 rounded-lg mb-8">
                <button
                    className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${selectedLevel === "Vocational" ? "bg-white shadow text-black" : "text-gray-500 hover:text-gray-700"}`}
                    onClick={() => setSelectedLevel("Vocational")}
                >
                    Vocational (ปวช.)
                </button>
                <button
                    className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${selectedLevel === "High Vocational" ? "bg-white shadow text-black" : "text-gray-500 hover:text-gray-700"}`}
                    onClick={() => setSelectedLevel("High Vocational")}
                >
                    High Vocational (ปวส.)
                </button>
            </div>

            {/* Add Form */}
            <div className="flex gap-2 mb-8">
                <Input
                    value={newMajor}
                    onChange={(e) => setNewMajor(e.target.value)}
                    placeholder={`Enter ${selectedLevel === "Vocational" ? "ปวช." : "ปวส."} Major Name`}
                />
                <Button onClick={handleAdd}>Add Major</Button>
            </div>

            {/* List */}
            <div className="bg-white text-black p-4 rounded shadow space-y-2">
                <div className="text-xs font-bold text-gray-400 uppercase mb-2">
                    {selectedLevel} Majors
                </div>
                {filteredMajors.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">No majors found for this level.</p>
                ) : (
                    filteredMajors.map((m) => (
                        <div key={m.id} className="flex justify-between items-center p-3 border-b last:border-0 hover:bg-gray-50">
                            <span>{m.name}</span>
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(m.id, m.name)} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
