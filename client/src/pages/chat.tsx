import { useState, useEffect, useRef } from "react";
import { format } from "date-fns";
import { Send, Bot, User, Search, MessageSquareX, Phone } from "lucide-react";
import { useConversations, useMessages } from "@/hooks/use-conversations";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function Chat() {
  const { conversations, updateConversation } = useConversations();
  const [activeId, setActiveId] = useState<number | undefined>(undefined);
  const [search, setSearch] = useState("");

  const filteredConversations = conversations.filter(c => 
    c.contact.name?.toLowerCase().includes(search.toLowerCase()) || 
    c.contact.phoneNumber.includes(search)
  );

  const activeConversation = conversations.find(c => c.id === activeId);
  const { messages, sendMessage, isSending } = useMessages(activeId);
  
  const [msgInput, setMsgInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (activeId && activeConversation?.unreadCount && activeConversation.unreadCount > 0) {
      updateConversation({ id: activeId, unreadCount: 0 });
    }
  }, [activeId, activeConversation, updateConversation]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgInput.trim() || !activeId) return;
    sendMessage({ id: activeId, content: msgInput.trim() });
    setMsgInput("");
  };

  return (
    <div className="flex h-full w-full bg-background">
      {/* Conversations List Sidebar */}
      <div className="w-[380px] h-full border-r border-border flex flex-col bg-card/30">
        <div className="p-4 border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
          <h2 className="font-display font-semibold text-xl mb-4">Conversations</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search chats..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-11 bg-background/50 rounded-xl border-border focus-visible:ring-primary/20"
            />
          </div>
        </div>

        <ScrollArea className="flex-1 p-2">
          <div className="space-y-1 pb-4">
            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground flex flex-col items-center gap-2">
                <MessageSquareX className="w-8 h-8 opacity-20" />
                <p className="text-sm">No conversations found</p>
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setActiveId(conv.id)}
                  className={cn(
                    "w-full flex items-start gap-3 p-3 rounded-xl transition-all duration-200 text-left relative overflow-hidden group",
                    activeId === conv.id 
                      ? "bg-primary/10 border border-primary/20 shadow-sm" 
                      : "hover:bg-muted border border-transparent"
                  )}
                >
                  <Avatar className="w-12 h-12 border border-background shadow-sm">
                    <AvatarImage src={conv.contact.profilePicUrl || ""} />
                    <AvatarFallback className="bg-primary/5 text-primary font-medium">
                      {conv.contact.name?.substring(0, 2).toUpperCase() || <User className="w-5 h-5" />}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 overflow-hidden">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold text-sm truncate text-foreground">
                        {conv.contact.name || conv.contact.phoneNumber.split('@')[0]}
                      </span>
                      {conv.unreadCount > 0 && (
                        <Badge variant="default" className="h-5 px-1.5 min-w-5 flex justify-center text-[10px] rounded-full">
                          {conv.unreadCount}
                        </Badge>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs text-muted-foreground truncate">
                      {conv.botMode ? (
                        <Bot className="w-3.5 h-3.5 text-primary shrink-0" />
                      ) : (
                        <User className="w-3.5 h-3.5 text-accent shrink-0" />
                      )}
                      <span className="truncate">
                        {conv.contact.phoneNumber.split('@')[0]}
                      </span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Active Chat Area */}
      <div className="flex-1 flex flex-col h-full bg-background/50 relative">
        {activeId && activeConversation ? (
          <>
            {/* Chat Header */}
            <div className="h-16 px-6 border-b border-border/50 bg-card/80 backdrop-blur-md flex items-center justify-between sticky top-0 z-10 shadow-sm">
              <div className="flex items-center gap-4">
                <Avatar className="w-10 h-10 border border-border">
                  <AvatarImage src={activeConversation.contact.profilePicUrl || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary">
                    <User className="w-5 h-5" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-semibold text-foreground leading-none mb-1">
                    {activeConversation.contact.name || activeConversation.contact.phoneNumber.split('@')[0]}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Phone className="w-3 h-3" />
                    {activeConversation.contact.phoneNumber.split('@')[0]}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-muted/50 px-4 py-2 rounded-full border border-border/50 shadow-inner inset-shadow-sm">
                <span className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Bot className={cn("w-4 h-4", activeConversation.botMode ? "text-primary" : "text-muted-foreground")} /> 
                  Bot Mode
                </span>
                <Switch 
                  checked={activeConversation.botMode}
                  onCheckedChange={(checked) => updateConversation({ id: activeConversation.id, botMode: checked })}
                  className="data-[state=checked]:bg-primary"
                />
              </div>
            </div>

            {/* Messages Area */}
            <ScrollArea className="flex-1 p-6 relative">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] pointer-events-none mix-blend-overlay" />
              <div className="space-y-6 max-w-3xl mx-auto relative z-10 pb-6">
                {messages.map((msg, idx) => {
                  const showTime = idx === 0 || new Date(msg.timestamp).getTime() - new Date(messages[idx-1].timestamp).getTime() > 300000;
                  
                  return (
                    <div key={msg.id} className="space-y-1">
                      {showTime && (
                        <div className="flex justify-center my-6">
                          <span className="text-[10px] uppercase tracking-wider font-semibold px-3 py-1 bg-muted/80 rounded-full text-muted-foreground backdrop-blur-sm border border-border/50 shadow-sm">
                            {format(new Date(msg.timestamp), 'MMM d, h:mm a')}
                          </span>
                        </div>
                      )}
                      <div className={cn("flex w-full", msg.fromMe ? "justify-end" : "justify-start")}>
                        <div 
                          className={cn(
                            "max-w-[75%] px-5 py-3 rounded-2xl text-[15px] leading-relaxed shadow-sm relative group",
                            msg.fromMe 
                              ? "bg-primary text-primary-foreground rounded-tr-sm" 
                              : "bg-card border border-border/50 text-card-foreground rounded-tl-sm shadow-md shadow-black/5"
                          )}
                        >
                          {msg.content}
                          <span className={cn(
                            "text-[10px] mt-1.5 block opacity-0 group-hover:opacity-70 transition-opacity",
                            msg.fromMe ? "text-primary-foreground/90 text-right" : "text-muted-foreground"
                          )}>
                            {format(new Date(msg.timestamp), 'HH:mm')}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Input Area */}
            <div className="p-4 bg-card/80 backdrop-blur-md border-t border-border/50 z-10">
              <form onSubmit={handleSend} className="max-w-4xl mx-auto flex items-end gap-3 bg-background rounded-2xl p-2 border border-border shadow-sm focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all">
                <Input
                  value={msgInput}
                  onChange={(e) => setMsgInput(e.target.value)}
                  placeholder={activeConversation.botMode ? "Bot is handling replies... Type to override" : "Type a message..."}
                  className="flex-1 border-0 shadow-none focus-visible:ring-0 text-[15px] min-h-[44px] bg-transparent"
                  autoComplete="off"
                />
                <Button 
                  type="submit" 
                  disabled={!msgInput.trim() || isSending}
                  className="h-11 w-11 rounded-xl shrink-0 hover-elevate shadow-md shadow-primary/20"
                >
                  <Send className="w-5 h-5 ml-1" />
                </Button>
              </form>
            </div>
          </>
        ) : (
          /* Empty State */
          <div className="h-full flex flex-col items-center justify-center bg-background relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/5 via-background to-background" />
            <div className="w-24 h-24 bg-card rounded-3xl shadow-xl shadow-black/5 border border-border/50 flex items-center justify-center mb-6 relative z-10">
              <MessageSquareX className="w-10 h-10 text-primary/40" />
            </div>
            <h2 className="text-2xl font-display font-bold text-foreground mb-2 relative z-10">Select a conversation</h2>
            <p className="text-muted-foreground max-w-sm text-center relative z-10">
              Choose a contact from the left sidebar to view messages and manage bot interactions.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
