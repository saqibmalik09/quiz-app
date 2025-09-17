"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Eye, ArchiveRestore } from "lucide-react";

import { apiRequest } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface CandidateTest {
  id: string;
  testName: string;
  candidateName: string;
  email: string;
  score: number;
  status: string;
  completedAt: string;
}

export default function CandidateTestsPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [candidateTests, setCandidateTests] = useState<CandidateTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<{
    id: string;
    email: string;
  } | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const storedUser = localStorage.getItem("user");
        if (!storedUser) {
          toast({
            variant: "destructive",
            title: "Error",
            description: "User not logged in!",
          });
          return;
        }

        const user = JSON.parse(storedUser);
        const userId = user.userId;
     const data = await apiRequest<any[]>(`/quiz/results/user/${userId}`);
    console.log("data=>", data);

    const formattedResults = data.map((result: any) => ({
      id: result._id,
      testName: result.quizId.title,
      candidateName: result.user.name || "Unknown",
      email: result.user.email || "Unknown",
      score: result.score,
      status: result.status || "Not Started", // Status is at root level, not in user object
      archived: result.archived,
      completedAt: result.createdAt,
    }));

        setCandidateTests(formattedResults);
      } catch (error) {
        console.error("Error fetching results:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, []);

  const handleViewResults = (id: string) => {
    router.push(`results/${id}`);
  };

  const handleOpenDialog = (id: string, email: string) => {
    setShareTarget({ id, email });
    setDialogOpen(true);
  };
const handleArchive = async (id: string, email: string) => {
  try {
    const data = await apiRequest<any>(`/quiz/result/archive/${id}`, { method: "POST" })
    // Optionally refetch results or update state
    setCandidateTests((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, archived: data.archived } : t
      )
    );
  } catch (err) {
    console.error("Error archiving:", err);
  }
};



  const handleConfirmShare = async () => {
    if (!shareTarget) return;
    setIsSharing(true);
    try {
      await apiRequest("/quiz/results/share", {
        method: "POST",
        body: {
          resultId: shareTarget.id,
          email: shareTarget.email,
        },
      });
      toast({
        title: "Result Shared",
        description: `Email sent to ${shareTarget.email}`,
      });
      setDialogOpen(false);
      setShareTarget(null);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to share result",
        description: "Something went wrong",
      });
    } finally {
      setIsSharing(false);
    }
  };

  if (loading) {
    return <div className="text-center py-10">Loading...</div>;
  }

  const displayedTests = candidateTests.filter((test: any) =>
    showArchived ? test.archived === "YES" : test.archived !== "YES"
  );
  return (
    <div className="container mx-auto py-10">
      <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-2xl font-bold">
          {showArchived ? "Archived Results" : "Candidate Test Results"}
        </CardTitle>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowArchived(!showArchived)}
        >
          {showArchived ? "Back to Active Results" : "View Archived Results"}
        </Button>
      </CardHeader>

      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Test Name</TableHead>
              <TableHead>Candidate Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedTests.map((test: any) => (
              <TableRow key={test.id}>
                <TableCell className="font-medium">{test.testName}</TableCell>
                <TableCell>{test.candidateName}</TableCell>
                <TableCell>{test.email}</TableCell>
                <TableCell>{test.score}</TableCell>
                <TableCell>{test.status}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewResults(test.id)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Button>
                 
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleArchive(test.id, test.email)}
                      >
                        
                       {showArchived?"Un Archive": "Archive" }
                      </Button>
                  
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenDialog(test.id, test.email)}
                    >
                      Share
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>

      {/* Controlled Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Share</DialogTitle>
            <DialogDescription>
              Do you want to send the result link to{" "}
              <strong>{shareTarget?.email || "user"}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={isSharing}
            >
              Cancel
            </Button>
            <Button onClick={handleConfirmShare} disabled={isSharing}>
              {isSharing ? "Sharing..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
