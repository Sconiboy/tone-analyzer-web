import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Loader2, Copy, CheckCircle2, AlertCircle, AlertTriangle, MessageSquare, Mail, Users } from "lucide-react";
import { toast } from "sonner";
import { APP_TITLE } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

type MessageType = "sms" | "email";
type Relationship = "friend" | "coworker" | "other";

export default function Home() {
  const { user, loading: authLoading } = useAuth();
  const [messageText, setMessageText] = useState("");
  const [messageType, setMessageType] = useState<MessageType>("sms");
  const [relationship, setRelationship] = useState<Relationship>("friend");
  const [additionalContext, setAdditionalContext] = useState("");
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [copiedResponse, setCopiedResponse] = useState<string | null>(null);

  const analyzeMutation = trpc.analysis.analyze.useMutation({
    onSuccess: (data) => {
      setAnalysisResult(data);
    },
    onError: (error) => {
      toast.error("Analysis failed", {
        description: error.message,
      });
    },
  });

  const handleAnalyze = () => {
    if (!messageText.trim()) {
      toast.error("Please enter a message to analyze");
      return;
    }

    analyzeMutation.mutate({
      messageText,
      messageType,
      relationship,
      additionalContext: additionalContext.trim() || undefined,
    });
  };

  const handleCopyResponse = (responseType: string, responseText: string) => {
    navigator.clipboard.writeText(responseText);
    setCopiedResponse(responseType);
    toast.success("Response copied to clipboard");
    setTimeout(() => setCopiedResponse(null), 2000);
  };

  const getColorStyles = (colorCode: string) => {
    switch (colorCode) {
      case "green":
        return {
          bg: "bg-tone-positive/10",
          border: "border-tone-positive",
          text: "text-tone-positive",
          icon: CheckCircle2,
        };
      case "yellow":
        return {
          bg: "bg-tone-neutral/10",
          border: "border-tone-neutral",
          text: "text-tone-neutral",
          icon: AlertTriangle,
        };
      case "red":
        return {
          bg: "bg-tone-negative/10",
          border: "border-tone-negative",
          text: "text-tone-negative",
          icon: AlertCircle,
        };
      default:
        return {
          bg: "bg-muted",
          border: "border-border",
          text: "text-foreground",
          icon: AlertCircle,
        };
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="text-center space-y-6 max-w-md">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold text-foreground">{APP_TITLE}</h1>
            <p className="text-lg text-muted-foreground">
              Analyze message tone and craft perfect responses in real-time
            </p>
          </div>
          <div className="flex gap-4 items-center justify-center text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              <span>SMS</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              <span>Email</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>Context-aware</span>
            </div>
          </div>
          <Button size="lg" asChild>
            <a href={getLoginUrl()}>Get Started</a>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container max-w-6xl py-8">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-foreground mb-2">{APP_TITLE}</h1>
          <p className="text-muted-foreground">Paste your message and get instant tone analysis with suggested responses</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <Card>
            <CardHeader>
              <CardTitle>Analyze Message</CardTitle>
              <CardDescription>Paste the message and provide context for accurate analysis</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="message">Message Text</Label>
                <Textarea
                  id="message"
                  placeholder="Paste the message here..."
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  rows={6}
                  className="resize-none"
                />
              </div>

              <div className="space-y-2">
                <Label>Message Type</Label>
                <RadioGroup value={messageType} onValueChange={(v) => setMessageType(v as MessageType)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="sms" id="sms" />
                    <Label htmlFor="sms" className="font-normal cursor-pointer">SMS / Text Message</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="email" id="email" />
                    <Label htmlFor="email" className="font-normal cursor-pointer">Email</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label>Relationship</Label>
                <RadioGroup value={relationship} onValueChange={(v) => setRelationship(v as Relationship)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="friend" id="friend" />
                    <Label htmlFor="friend" className="font-normal cursor-pointer">Friend</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="coworker" id="coworker" />
                    <Label htmlFor="coworker" className="font-normal cursor-pointer">Co-worker</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="other" id="other" />
                    <Label htmlFor="other" className="font-normal cursor-pointer">Other</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label htmlFor="context">Additional Context (Optional)</Label>
                <Textarea
                  id="context"
                  placeholder="Any relevant conversation history or context..."
                  value={additionalContext}
                  onChange={(e) => setAdditionalContext(e.target.value)}
                  rows={3}
                  className="resize-none"
                />
              </div>

              <Button
                onClick={handleAnalyze}
                disabled={analyzeMutation.isPending || !messageText.trim()}
                className="w-full"
                size="lg"
              >
                {analyzeMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  "Analyze Tone"
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Results Section */}
          <div className="space-y-6">
            {analysisResult ? (
              <>
                {/* Tone Analysis */}
                <Card className={`border-2 ${getColorStyles(analysisResult.colorCode).border} ${getColorStyles(analysisResult.colorCode).bg}`}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      {(() => {
                        const Icon = getColorStyles(analysisResult.colorCode).icon;
                        return <Icon className={`h-5 w-5 ${getColorStyles(analysisResult.colorCode).text}`} />;
                      })()}
                      <span className={getColorStyles(analysisResult.colorCode).text}>
                        {analysisResult.sentiment.charAt(0).toUpperCase() + analysisResult.sentiment.slice(1)} Tone
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-semibold mb-2">Analysis</h4>
                      <p className="text-sm text-foreground/80">{analysisResult.toneAnalysis}</p>
                    </div>

                    {analysisResult.impliedMeanings && analysisResult.impliedMeanings.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-2">Implied Meanings</h4>
                        <ul className="list-disc list-inside space-y-1 text-sm text-foreground/80">
                          {analysisResult.impliedMeanings.map((meaning: string, idx: number) => (
                            <li key={idx}>{meaning}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Suggested Responses */}
                {analysisResult.suggestedResponses && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Suggested Responses</CardTitle>
                      <CardDescription>Choose a response style that fits your needs</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {Object.entries(analysisResult.suggestedResponses).map(([type, response]) => (
                        <div key={type} className="p-3 bg-muted rounded-lg space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm capitalize">{type}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCopyResponse(type, response as string)}
                            >
                              {copiedResponse === type ? (
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                          <p className="text-sm text-foreground/80">{response as string}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <Card className="h-full flex items-center justify-center min-h-[400px]">
                <CardContent className="text-center text-muted-foreground">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Enter a message and click "Analyze Tone" to see results</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
