"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CheckCircle, XCircle } from "lucide-react";
import { apiRequest } from "@/lib/api"; // your axios wrapper or fetch util

interface DetailedResult {
  question: string;
  options: string[];
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
}

interface ResultData {
  quizTitle: string;
  totalScore: number;
  detailedResults: DetailedResult[];
}

export default function PublicResultPage() {
  const { id } = useParams();
  const [result, setResult] = useState<ResultData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const data = await apiRequest<ResultData>(`/quiz/results/result/${id}`);
        setResult(data);
      } catch (err) {
        console.error("Failed to load result:", err);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchResult();
  }, [id]);

  if (loading) return <div className="p-10 text-center">Loading result...</div>;
  if (!result)
    return (
      <div className="p-10 text-center text-red-500">Result not found.</div>
    );

  return (
    <div className="container mx-auto py-10 space-y-6">
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-bold">
            {result.quizTitle} - Result Summary
          </h1>
        </CardHeader>
        <CardContent>
          <p className="text-lg">
            Score: <strong>{result.totalScore}</strong>
          </p>
        </CardContent>
      </Card>

      {result.detailedResults.map((r, index) => (
        <Card key={index}>
          <CardHeader>
            <h2 className="font-semibold">{`Q${index + 1}: ${r.question}`}</h2>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {r.options.map((option, i) => {
                const isSelected = r.selectedAnswer === option;
                const isCorrect = r.correctAnswer === option;

                let className =
                  "p-2 rounded-md border flex items-center justify-between";
                if (isCorrect)
                  className += " bg-green-100 text-green-800 border-green-300";
                if (isSelected && !isCorrect)
                  className += " bg-red-100 text-red-800 border-red-300";

                return (
                  <li key={i} className={className}>
                    <span>{option}</span>
                    {isCorrect ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : isSelected ? (
                      <XCircle className="w-5 h-5 text-red-600" />
                    ) : null}
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 text-sm">
              <p>
                <strong>Your Answer:</strong>{" "}
                {r.selectedAnswer || (
                  <span className="text-gray-400 italic">Not answered</span>
                )}
              </p>
              {!r.isCorrect && (
                <p className="text-gray-500">
                  <strong>Correct Answer:</strong> {r.correctAnswer}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
