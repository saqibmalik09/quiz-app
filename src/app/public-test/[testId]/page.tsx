// ./src/app/public-test/[testId]/page.tsx
"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Loader2, Clock, User } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
// import { Alert, AlertDescription } from '@/components/ui/alert';
// import { AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';

interface Question {
  _id: string;
  text: string;
  options: string[];
  correctAnswer: number;
}

interface Quiz {
  _id: string;
  title: string;
  description?: string;
  questions: Question[];
  timeLimit?: number;
}

export default function PublicTestPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const testId = params.testId as string;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState("");
  const [userName, setUserName] = useState("");
  const [hasStarted, setHasStarted] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: string]: number }>({});
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [validationError, setValidationError] = useState('');
  const [isQuizCompleted, setIsQuizCompleted] = useState(false);


  useEffect(() => {
    if (testId) {
      fetchQuiz();
    }
  }, [testId]);

  useEffect(() => {
    if (hasStarted && timeLeft !== null && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev === null || prev <= 1) {
            handleSubmitTest();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [hasStarted, timeLeft]);

  const fetchQuiz = async () => {
    try {
      const response: Quiz = await apiRequest(`/quiz/public/${testId}`, {
        method: "GET",
      });
      setQuiz(response);
      // console.log("response=>:",response)
      if (response.timeLimit) {
        setTimeLeft(response.timeLimit * 60); // Convert minutes to seconds
      }
    } catch (error) {
      console.error("Error fetching quiz:", error);
      toast({
        title: "Error",
        description:
          "Failed to load the quiz. The test may not exist or be unavailable.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };


  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

const handleStartTest = async () => {
  if (!userEmail.trim()) {
    setEmailError("Email is required");
    return;
  }
  if (!validateEmail(userEmail)) {
    setEmailError("Please enter a valid email address");
    return;
  }
  if (!userName.trim()) {
    toast({
      title: "Name required",
      description: "Please enter your name to continue.",
      variant: "destructive",
    });
    return;
  }

  try {
    const submissionData = {
      quizId: testId,
      userEmail: userEmail,
      userName: userName,
    };

    console.log("Starting quiz with:", submissionData);
    setEmailError("");
    setHasStarted(true);
        
    const response = await apiRequest("/quiz/test/start-user", {
      method: "POST",
      body: submissionData,
    });
    
    
      toast({
        title: "Quiz Started",
        description: "All options are compulsory",
      });
    // Optional: Store the resultId if you need it later
    
  } catch (error) {
    console.error("Error starting quiz:", error);
    toast({
      title: "Failed to start quiz",
      description: "Please try again.",
      variant: "destructive",
    });
  }
};
    const validateCurrentAnswer = () => {
      const currentAnswer = answers[currentQuestion._id];
      return currentAnswer !== undefined && currentAnswer !== null;
    };

  const handleNextQuestion = () => {
      if (!validateCurrentAnswer()) {
      setValidationError('Please select an answer before proceeding to the next question.');
      return;
    }
    setValidationError('');
    if (quiz && currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
    setValidationError('');
  };

  const handleSubmitTest = async () => {
    if (!validateCurrentAnswer()) {
      setValidationError('Please select an answer before proceeding to the next question.');
      return;
    }
    setValidationError('');
    if (isSubmitting || isCompleted) return;
    setIsSubmitting(true);

    try {
      const submissionData = {
        quizId: testId,
        userEmail: userEmail,
        userName: userName,
        answers: answers,
        isPublicAttempt: true,
        completedAt: new Date().toISOString(),
      };

      await apiRequest("/quiz/test/submit-public", {
        method: "POST",
        body: submissionData,
      });

      toast({
        title: "Test submitted",
        description: "Your answers have been submitted successfully!",
      });

      setIsCompleted(true);
    } catch (error) {
      console.error("Error submitting test:", error);
      toast({
        title: "Submission failed",
        description: "Failed to submit your answers. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
     const handleAnswerChange = (questionId:any, optionIndex:any) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: optionIndex
    }));
    // Clear validation error when user selects an option
    if (validationError) {
      setValidationError('');
    }
  };
  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  const getProgress = () => {
    if (!quiz) return 0;
    return ((currentQuestionIndex + 1) / quiz.questions.length) * 100;
  };

  const getAnsweredCount = () => {
    return Object.keys(answers).length;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Quiz Not Found</h2>
            <p className="text-muted-foreground">
              The quiz you're looking for doesn't exist or is no longer
              available.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isCompleted) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h2 className="text-xl font-semibold mb-2">Test Completed!</h2>
            <p className="text-muted-foreground mb-4">
             Please ping the Administrator on Teams on this email  id - amitesh@iconnectgroup.com

            </p>

          </CardContent>
        </Card>
      </div>
    );
  }

  if (!hasStarted) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center">{quiz.title}</CardTitle>
            {quiz.description && (
              <p className="text-center text-muted-foreground">
                {quiz.description}
              </p>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter your full name"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={userEmail}
                onChange={(e) => {
                  setUserEmail(e.target.value);
                  setEmailError("");
                }}
                className={emailError ? "border-red-500" : ""}
              />
              {emailError && (
                <p className="text-sm text-red-500">{emailError}</p>
              )}
            </div>

            <div className="bg-blue-50 p-3 rounded-lg text-sm">
              <p>
                <strong>Quiz Details:</strong>
              </p>
              <p>• {quiz.questions.length} questions</p>
              {quiz.timeLimit && <p>• {quiz.timeLimit} minutes time limit</p>}
              <p>• Your email will be used to identify your submission</p>
            </div>

            <Button onClick={handleStartTest} className="w-full">
              Start Quiz
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  // console.log("currentQuestion:",currentQuestion)
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <Card className="mb-4">
          <CardContent className="pt-4">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-xl font-semibold">{quiz.title}</h1>
                <p className="text-sm text-muted-foreground">
                  Question {currentQuestionIndex + 1} of {quiz.questions.length}{" "}
                  •{getAnsweredCount()}/{quiz.questions.length} answered
                </p>
              </div>
              {timeLeft !== null && (
                <div className="flex items-center space-x-2 text-sm">
                  <Clock className="h-4 w-4" />
                  <span
                    className={
                      timeLeft < 300 ? "text-red-600 font-semibold" : ""
                    }
                  >
                    {formatTime(timeLeft)}
                  </span>
                </div>
              )}
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${getProgress()}%` }}
              ></div>
            </div>
          </CardContent>
        </Card>

        {/* Question */}
        <Card className="mb-4">
          <CardContent className="pt-6">
            <h2 className="text-lg font-medium mb-4">
              Question:
              {currentQuestion?.text}
            </h2>
           <RadioGroup 
            value={answers[currentQuestion._id]?.toString() || ""} 
            onValueChange={(value) => handleAnswerChange(currentQuestion._id, parseInt(value))}
            className="space-y-3"
          >
            {currentQuestion.options.map((option:any, index:any) => (
              <div key={index} className="flex items-center space-x-3">
                <RadioGroupItem 
                  value={index.toString()} 
                  id={`option-${index}`}
                  className="mt-0.5"
                />
                <Label 
                  htmlFor={`option-${index}`} 
                  className="cursor-pointer text-sm leading-relaxed flex-1"
                >
                  {option}
                </Label>
              </div>
            ))}
          </RadioGroup>

               {/* Validation Error */}
          {validationError && (
            <>
             <div className="mt-5 text-sm font-medium text-red-600 bg-red-50 border border-red-200 px-4 py-2 rounded-lg">
              {validationError}
            </div>
            </>
            
          )}
          </CardContent>
        </Card>

        {/* Navigation */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex justify-between">
              <Button
                variant="outline"
                onClick={handlePreviousQuestion}
                disabled={currentQuestionIndex === 0}
              >
                Previous
              </Button>

              <div className="space-x-2">
                {currentQuestionIndex === quiz.questions.length - 1 ? (
                  <Button
                    onClick={handleSubmitTest}
                    disabled={isSubmitting}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      "Submit Quiz"
                    )}
                  </Button>
                ) : (
                  <Button onClick={handleNextQuestion}>Next</Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
