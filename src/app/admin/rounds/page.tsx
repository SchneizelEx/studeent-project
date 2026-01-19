"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { collection, addDoc, getDocs, query, orderBy, Timestamp, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ExamRound } from "@/lib/types";

export default function ExamRoundsPage() {
    const { hasRole, loading } = useAuth();
    const [rounds, setRounds] = useState<ExamRound[]>([]);
    const [isOpen, setIsOpen] = useState(false);

    // Form State
    const [academicYear, setAcademicYear] = useState("");
    const [roundName, setRoundName] = useState("");
    const [level, setLevel] = useState<"Vocational" | "High Vocational">("Vocational");
    const [type, setType] = useState<"3-CH" | "5-CH">("3-CH");
    const [startDate, setStartDate] = useState<Date>();
    const [endDate, setEndDate] = useState<Date>();
    const [editingId, setEditingId] = useState<string | null>(null);

    useEffect(() => {
        fetchRounds();
    }, []);

    const fetchRounds = async () => {
        try {
            const q = query(collection(db, "exam_rounds"), orderBy("startDate", "desc"));
            const querySnapshot = await getDocs(q);
            const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as ExamRound[];
            setRounds(data);
        } catch (error) {
            console.error("Error fetching rounds:", error);
        }
    };

    const handleSave = async () => {
        if (!startDate || !endDate || !academicYear || !roundName) return;

        const payload = {
            academicYear,
            roundName,
            level,
            type,
            startDate: Timestamp.fromDate(startDate),
            endDate: Timestamp.fromDate(endDate),
            isOpen: true,
        };

        try {
            if (editingId) {
                await updateDoc(doc(db, "exam_rounds", editingId), payload);
            } else {
                await addDoc(collection(db, "exam_rounds"), payload);
            }
            setIsOpen(false);
            fetchRounds();
        } catch (error) {
            console.error("Error saving round:", error);
        }
    };

    const openCreate = () => {
        setEditingId(null);
        setAcademicYear("");
        setRoundName("");
        setStartDate(undefined);
        setEndDate(undefined);
        setIsOpen(true);
    };

    const openEdit = (round: ExamRound) => {
        setEditingId(round.id);
        setAcademicYear(round.academicYear);
        setRoundName(round.roundName);
        setLevel(round.level);
        setType(round.type);
        setStartDate(round.startDate?.seconds ? new Date(round.startDate.seconds * 1000) : undefined);
        setEndDate(round.endDate?.seconds ? new Date(round.endDate.seconds * 1000) : undefined);
        setIsOpen(true);
    };

    if (loading) return <div>Loading...</div>;
    if (!hasRole("ADMIN")) return <div>Access Denied</div>;

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Manage Exam Rounds</h1>

                <Dialog open={isOpen} onOpenChange={setIsOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={openCreate}>Create New Round</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingId ? "Edit Exam Round" : "Create Exam Round"}</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label>Academic Year</Label>
                                <Input value={academicYear} onChange={e => setAcademicYear(e.target.value)} placeholder="2567" />
                            </div>
                            <div className="grid gap-2">
                                <Label>Semester</Label>
                                <Select value={roundName} onValueChange={setRoundName}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select Semester" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="1">1</SelectItem>
                                        <SelectItem value="2">2</SelectItem>
                                        <SelectItem value="S">S (Summer)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>Level</Label>
                                <Select value={level} onValueChange={(v: any) => setLevel(v)}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Vocational">Vocational (ปวช.)</SelectItem>
                                        <SelectItem value="High Vocational">High Vocational (ปวส.)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>Type</Label>
                                <Select value={type} onValueChange={(v: any) => setType(v)}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="3-CH">3 Chapter Exam</SelectItem>
                                        <SelectItem value="5-CH">5 Chapter Exam</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>Start Date</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" className={cn("justify-start text-left font-normal", !startDate && "text-muted-foreground")}>
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {startDate ? format(startDate, "PPP") : "Pick a date"}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar mode="single" selected={startDate} onSelect={setStartDate} initialFocus />
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <div className="grid gap-2">
                                <Label>End Date</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" className={cn("justify-start text-left font-normal", !endDate && "text-muted-foreground")}>
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {endDate ? format(endDate, "PPP") : "Pick a date"}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar mode="single" selected={endDate} onSelect={setEndDate} initialFocus />
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleSave}>{editingId ? "Update" : "Create"}</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid gap-4">
                {rounds.map(round => (
                    <div key={round.id} className="p-4 border rounded shadow bg-white flex justify-between items-center">
                        <div>
                            <h3 className="font-bold">{round.roundName} ({round.academicYear})</h3>
                            <p className="text-sm text-gray-500">
                                {round.level === "Vocational" ? "ปวช." : "ปวส."} - {round.type}
                            </p>
                            <p className="text-sm">
                                {round.startDate?.seconds ? format(new Date(round.startDate.seconds * 1000), "PPP") : "TBD"} -
                                {round.endDate?.seconds ? format(new Date(round.endDate.seconds * 1000), "PPP") : "TBD"}
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className={`px-2 py-1 rounded text-sm ${round.isOpen ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                {round.isOpen ? "Open" : "Closed"}
                            </div>
                            <Button variant="outline" size="sm" onClick={() => openEdit(round)}>Edit</Button>
                        </div>
                    </div>
                ))}
            </div>
        </div >
    );
}
