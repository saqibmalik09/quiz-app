"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2,
  Plus,
  Trash2,
  Copy,
  Check,
  Mail,
  Facebook,
  Twitter,
  Linkedin,
  Share2,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface TeamMember {
  _id: string;
  email: string;
  name: string;
}

interface ShareTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  testId: string;
  testName: string;
}

export function ShareTestModal({
  isOpen,
  onClose,
  testId,
  testName,
}: ShareTestModalProps) {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSharing, setIsSharing] = useState(false);
  const [bulkEmails, setBulkEmails] = useState("");
  const [activeTab, setActiveTab] = useState("team");
  const [testLink, setTestLink] = useState("");
  const [linkCopied, setLinkCopied] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      fetchTeamMembers();
      generateTestLink();
      // Reset states when modal opens
      setSelectedMembers([]);
      setBulkEmails("");
      setActiveTab("team");
      setLinkCopied(false);
    }
  }, [isOpen]);

  const generateTestLink = () => {
    // Generate public test link - you might want to use your actual domain
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
    const publicLink = `${baseUrl}/public-test/${testId}`;
    setTestLink(publicLink);
  };

  const fetchTeamMembers = async () => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      toast({
        title: "Error",
        description: "You must be logged in to view your team.",
        variant: "destructive",
      });
      onClose();
      return;
    }

    const user = JSON.parse(storedUser);
    const teamAdminId = user.userId;

    try {
      const response: any = await apiRequest(`/user/${teamAdminId}/team`);
      setTeamMembers(response.team || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error?.response?.data?.message || "Failed to fetch team members.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMemberToggle = (memberId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const validateBulkEmails = () => {
    if (!bulkEmails.trim()) return [];

    const emails = bulkEmails
      .split(/[,\n]/)
      .map((email) => email.trim())
      .filter((email) => email.length > 0);

    // Remove duplicates
    const uniqueEmails = Array.from(
      new Set(emails.map((email) => email.toLowerCase()))
    );

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails = uniqueEmails.filter(
      (email) => !emailRegex.test(email)
    );

    if (invalidEmails.length > 0) {
      toast({
        title: "Invalid emails",
        description: `Please check these email addresses: ${invalidEmails
          .slice(0, 3)
          .join(", ")}${invalidEmails.length > 3 ? "..." : ""}`,
        variant: "destructive",
      });
      return null;
    }

    return uniqueEmails;
  };

  const handleShareTest = async () => {
    const hasTeamMembers = selectedMembers.length > 0;
    const validBulkEmails = validateBulkEmails();
    const hasBulkEmails = validBulkEmails && validBulkEmails.length > 0;

    if (!hasTeamMembers && !hasBulkEmails) {
      toast({
        title: "No recipients selected",
        description: "Please select team members or enter bulk emails.",
        variant: "destructive",
      });
      return;
    }

    setIsSharing(true);

    try {
      // Prepare the share request
      const shareData: any = {
        quizId: testId,
        testLink: testLink,
      };

      // Add team members if selected (existing logic)
      if (hasTeamMembers) {
        shareData.sharedWith = selectedMembers;
      }

      // Add bulk emails if valid (new logic for public sharing)
      if (hasBulkEmails && validBulkEmails) {
        shareData.bulkEmails = validBulkEmails;
        shareData.shareType = "public"; // Flag to indicate public sharing
      }

      await apiRequest("/quiz/share", {
        method: "POST",
        body: shareData,
      });

      const totalRecipients =
        selectedMembers.length + (validBulkEmails?.length || 0);

      toast({
        title: "Test shared",
        description: `${testName} has been shared with ${totalRecipients} recipients.`,
      });

      onClose();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error?.response?.data?.message ||
          "Failed to share test. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(testLink);
      setLinkCopied(true);
      toast({
        title: "Link copied",
        description: "Test link has been copied to clipboard.",
      });
      setTimeout(() => setLinkCopied(false), 3000);
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Please copy the link manually.",
        variant: "destructive",
      });
    }
  };

  const handleSocialShare = (platform: string) => {
    const encodedUrl = encodeURIComponent(testLink);
    const encodedText = encodeURIComponent(`Take this quiz: ${testName}`);

    let shareUrl = "";

    switch (platform) {
      case "whatsapp":
        shareUrl = `https://wa.me/?text=${encodedText}%20${encodedUrl}`;
        break;
      default:
        return;
    }

    window.open(shareUrl, "_blank", "width=600,height=400");
  };

  const getTotalRecipients = () => {
    const bulkEmailCount = bulkEmails.trim()
      ? bulkEmails.split(/[,\n]/).filter((email) => email.trim()).length
      : 0;
    return selectedMembers.length + bulkEmailCount;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-3xl h-[85vh] flex flex-col p-0">
        {/* Fixed Header */}
        <DialogHeader className="px-6 py-4 border-b shrink-0">
          <DialogTitle>Share Test: {testName}</DialogTitle>
        </DialogHeader>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-hidden px-6">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="h-full flex flex-col"
          >
            <TabsList className="grid w-full grid-cols-4 shrink-0 mt-4">
              <TabsTrigger value="team">Team Members</TabsTrigger>
              <TabsTrigger value="bulk">Bulk Emails</TabsTrigger>
              <TabsTrigger value="link">Share Link</TabsTrigger>
            </TabsList>

            <TabsContent value="team" className="flex-1 mt-4 overflow-y-auto">
              {isLoading ? (
                <div className="flex justify-center items-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : teamMembers.length > 0 ? (
                <div className="space-y-2 pb-4">
                  {teamMembers.map((member) => (
                    <div
                      key={member._id}
                      className="flex items-center space-x-2 py-2 px-2 rounded hover:bg-gray-50"
                    >
                      <Checkbox
                        id={member._id}
                        checked={selectedMembers.includes(member._id)}
                        onCheckedChange={() => handleMemberToggle(member._id)}
                      />
                      <Label
                        htmlFor={member._id}
                        className="flex flex-col cursor-pointer flex-1"
                      >
                        <span className="font-medium">{member.name}</span>
                        <span className="text-sm text-muted-foreground">
                          {member.email}
                        </span>
                      </Label>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">
                    No team members found. Add team members to your team first.
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="bulk" className="flex-1 mt-4 overflow-y-auto">
              <div className="space-y-4 pb-4">
                <div>
                  <h4 className="font-medium mb-2">Bulk Email Invitations</h4>
                  <p className="text-sm text-muted-foreground mb-4">
                    Enter multiple email addresses separated by commas or new
                    lines. Recipients will receive a test link and can attempt
                    the quiz without registration.
                  </p>
                  <Textarea
                    placeholder="email1@example.com, email2@example.com&#10;email3@example.com"
                    value={bulkEmails}
                    onChange={(e) => setBulkEmails(e.target.value)}
                    className="min-h-[150px] font-mono text-sm"
                  />
                  {bulkEmails.trim() && (
                    <div className="mt-2 text-sm text-muted-foreground">
                      {
                        bulkEmails
                          .split(/[,\n]/)
                          .filter((email) => email.trim()).length
                      }{" "}
                      email addresses detected
                    </div>
                  )}
                </div>

                <div className="text-sm text-muted-foreground bg-amber-50 p-3 rounded-lg">
                  <strong>Public Test Access:</strong> Recipients will receive
                  an email with a direct test link. They can take the test by
                  simply providing their email address - no account registration
                  required. All results will appear in your results dashboard.
                </div>
              </div>
            </TabsContent>

            <TabsContent value="link" className="flex-1 mt-4 overflow-y-auto">
              <div className="space-y-6 pb-4">
                <div>
                  <h4 className="font-medium mb-4">Public Test Link</h4>
                  <div className="flex gap-2">
                    <Input
                      value={testLink}
                      readOnly
                      className="font-mono text-sm"
                    />
                    <Button
                      variant="outline"
                      onClick={handleCopyLink}
                      className="shrink-0"
                    >
                      {linkCopied ? (
                        <>
                          <Check className="h-4 w-4 mr-1" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 mr-1" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Anyone with this link can attempt the test without logging
                    in or registering.
                  </p>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-4">Share on WhatsApp</h4>
                  <div className="grid grid-cols-1 gap-3">
                    <Button
                      variant="outline"
                      onClick={() => handleSocialShare("whatsapp")}
                      className="justify-start"
                    >
                      <MessageCircle className="h-4 w-4 mr-2 text-green-600" />
                      Share on WhatsApp
                      <ExternalLink className="h-3 w-3 ml-auto" />
                    </Button>
                  </div>
                </div>

                <div className="text-sm text-muted-foreground bg-blue-50 p-3 rounded-lg">
                  <strong>Note:</strong> The public link allows anyone to
                  attempt the test. You can track all results in your results
                  dashboard, including attempts from non-registered users.
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Fixed Footer */}
        <div className="px-6 py-4 border-t bg-white shrink-0">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">
              {getTotalRecipients() > 0 && (
                <span>{getTotalRecipients()} recipient(s) selected</span>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={handleShareTest} disabled={isSharing}>
                {isSharing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sharing...
                  </>
                ) : (
                  `Share Test`
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
