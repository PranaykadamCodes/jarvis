"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Bot, 
  User,
  Settings,
  MessageSquare
} from "lucide-react";

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  isAudio?: boolean;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "Hello! I'm JARVIS, your AI assistant. How can I help you today?",
      isUser: false,
      timestamp: new Date(),
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null); // Track which message is being spoken
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const addMessage = (text: string, isUser: boolean, isAudio = false) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      isUser,
      timestamp: new Date(),
      isAudio,
    };
    setMessages(prev => [...prev, newMessage]);
    return newMessage.id;
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() && !isRecording) return;

    const userMessage = inputText.trim();
    if (userMessage) {
      addMessage(userMessage, true);
      setInputText("");
      setIsLoading(true);

      try {
        const response = await fetch(`http://localhost:8000/chat/message`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            message: userMessage,
            speechEnabled 
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const messageId = addMessage(data.response, false);
          
          if (speechEnabled && data.audioUrl) {
            try {
              await playAudio(`http://localhost:8000${data.audioUrl}`, messageId);
            } catch (error) {
              console.error("Error playing audio:", error);
            }
          }
        } else {
          addMessage("Sorry, I couldn't process your request right now.", false);
        }
      } catch (error) {
        addMessage("Sorry, there was an error connecting to the assistant.", false);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleVoiceToggle = () => {
    if (isVoiceMode) {
      stopVoiceMode();
    } else {
      startVoiceMode();
    }
  };

  const startVoiceMode = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/wav" });
        await processVoiceInput(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setIsVoiceMode(true);
    } catch (error) {
      console.error("Error accessing microphone:", error);
    }
  };

  const stopVoiceMode = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    setIsVoiceMode(false);
  };

  const processVoiceInput = async (audioBlob: Blob) => {
    setIsLoading(true);
    
    try {
      // Convert speech to text
      const formData = new FormData();
      formData.append("file", audioBlob, "audio.wav");
      
      const sttResponse = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/voice/stt`, {
        method: "POST",
        body: formData,
      });

      if (sttResponse.ok) {
        const sttData = await sttResponse.json();
        const transcribedText = sttData.text;
        
        if (transcribedText) {
          addMessage(transcribedText, true, true);
          
          // Send to chat API
          const chatResponse = await fetch(`http://localhost:8000/chat/message`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              message: transcribedText,
              speechEnabled 
            }),
          });

          if (chatResponse.ok) {
            const chatData = await chatResponse.json();
            const messageId = addMessage(chatData.response, false);
            
            if (speechEnabled && chatData.audioUrl) {
              try {
                await playAudio(`http://localhost:8000${chatData.audioUrl}`, messageId);
              } catch (error) {
                console.error("Error playing audio:", error);
              }
            }
          }
        }
      }
    } catch (error) {
      addMessage("Sorry, I couldn't process your voice input.", false);
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = async (audioUrl: string, messageId?: string) => {
    try {
      console.log("Attempting to play audio:", audioUrl);
      setIsSpeaking(true);
      if (messageId) setSpeakingMessageId(messageId);
      
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      
      // Add event listeners for debugging
      audio.onloadstart = () => console.log("Audio loading started");
      audio.oncanplay = () => console.log("Audio can play");
      audio.onplay = () => console.log("Audio started playing");
      audio.onended = () => {
        console.log("Audio playback ended");
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      };
      audio.onerror = (e) => {
        console.error("Audio error:", e);
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      };
      
      await audio.play();
      console.log("Audio play() called successfully");
    } catch (error) {
      console.error("Error playing audio:", error);
      setIsSpeaking(false);
      setSpeakingMessageId(null);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <MessageSquare className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Chat with JARVIS</h1>
        </div>
        <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-3 bg-muted/50 rounded-lg px-4 py-3 border border-muted-foreground/20">
                    <div className="flex items-center space-x-2">
                      {speechEnabled ? (
                        <Volume2 className="h-4 w-4 text-primary" />
                      ) : (
                        <VolumeX className="h-4 w-4 text-muted-foreground" />
                      )}
                      <Label htmlFor="speech-toggle" className="text-sm font-medium">
                        {speechEnabled ? "Voice Response ON" : "Voice Response OFF"}
                      </Label>
                    </div>
                    <Switch
                      id="speech-toggle"
                      checked={speechEnabled}
                      onCheckedChange={setSpeechEnabled}
                      className="data-[state=checked]:bg-primary data-[state=unchecked]:bg-muted-foreground/20"
                    />
                  </div>
          <Button
            variant={isVoiceMode ? "destructive" : "default"}
            onClick={handleVoiceToggle}
            className="flex items-center space-x-2"
          >
            {isVoiceMode ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            <span>{isVoiceMode ? "Stop Voice" : "Start Voice"}</span>
          </Button>
        </div>
      </div>

      <Card className="h-[600px] flex flex-col">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center space-x-2">
            <Bot className="h-5 w-5" />
            <span>Conversation</span>
            {isLoading && <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />}
          </CardTitle>
        </CardHeader>
        
        <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
          <ScrollArea className="flex-1 px-6 py-4">
            <div className="space-y-4 pb-4 min-h-0">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.isUser
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    <div className="flex items-start space-x-2">
                      {!message.isUser && <Bot className="h-4 w-4 mt-1 flex-shrink-0" />}
                      {message.isUser && <User className="h-4 w-4 mt-1 flex-shrink-0" />}
                      <div className="flex-1">
                        <p className="text-sm break-words whitespace-pre-wrap">{message.text}</p>
                        <p className="text-xs opacity-70 mt-1">
                          {message.timestamp.toLocaleTimeString()}
                          {message.isAudio && " 🎤"}
                          {speakingMessageId === message.id && (
                            <span className="ml-2 text-primary">
                              <Volume2 className="h-3 w-3 inline animate-pulse" />
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-lg p-3 flex items-center space-x-2">
                    <Bot className="h-4 w-4" />
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          <div className="p-6 pt-4 border-t bg-muted/20">
            <div className="flex space-x-2">
              <Input
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={
                  isVoiceMode 
                    ? "Voice mode active - speak or type..." 
                    : "Type your message..."
                }
                disabled={isLoading}
                className="flex-1"
              />
              <Button
                variant={isRecording ? "destructive" : "outline"}
                onClick={handleVoiceToggle}
                disabled={isLoading}
                className="px-3"
              >
                {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </Button>
              <Button
                onClick={handleSendMessage}
                disabled={isLoading || (!inputText.trim() && !isRecording)}
                className="px-6"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>

            {isVoiceMode && (
              <div className="mt-2 text-center">
                <div className="inline-flex items-center space-x-2 text-sm text-muted-foreground">
                  {isRecording ? (
                    <>
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                      <span>Recording... Click to stop</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      <span>Voice mode active - speak now</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {isSpeaking && (
              <div className="mt-2 text-center">
                <div className="inline-flex items-center space-x-2 text-sm text-muted-foreground">
                  <Volume2 className="h-4 w-4 animate-pulse" />
                  <span>JARVIS is speaking...</span>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
