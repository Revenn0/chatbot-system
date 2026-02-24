import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type ConversationResponse, type MessageResponse } from "@shared/routes";
import { useSocket } from "./use-socket";
import { useEffect } from "react";

export function useConversations() {
  const queryClient = useQueryClient();
  const { on, off } = useSocket();

  const query = useQuery({
    queryKey: [api.conversations.list.path],
    queryFn: async () => {
      const res = await fetch(api.conversations.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch conversations");
      return api.conversations.list.responses[200].parse(await res.json());
    },
  });

  useEffect(() => {
    on("new_message", (data) => {
      // Optimistically update conversations list order and unread count
      queryClient.setQueryData(
        [api.conversations.list.path],
        (old: ConversationResponse[] | undefined) => {
          if (!old) return old;
          const filtered = old.filter((c) => c.id !== data.conversation.id);
          return [data.conversation, ...filtered];
        }
      );

      // Optimistically update messages if we're viewing this conversation
      const msgPath = buildUrl(api.conversations.getMessages.path, { id: data.conversation.id });
      queryClient.setQueryData(
        [msgPath],
        (old: MessageResponse[] | undefined) => {
          if (!old) return old;
          return [...old, data.message];
        }
      );
    });

    on("conversation_updated", (data) => {
      queryClient.setQueryData(
        [api.conversations.list.path],
        (old: ConversationResponse[] | undefined) => {
          if (!old) return old;
          return old.map((c) => (c.id === data.id ? data : c));
        }
      );
    });

    return () => {
      off("new_message");
      off("conversation_updated");
    };
  }, [on, off, queryClient]);

  const updateMutation = useMutation({
    mutationFn: async ({ id, botMode, unreadCount }: { id: number; botMode?: boolean; unreadCount?: number }) => {
      const url = buildUrl(api.conversations.update.path, { id });
      const res = await fetch(url, {
        method: api.conversations.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botMode, unreadCount }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update conversation");
      return api.conversations.update.responses[200].parse(await res.json());
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.conversations.list.path] });
    },
  });

  return {
    conversations: query.data || [],
    isLoading: query.isLoading,
    updateConversation: updateMutation.mutate,
  };
}

export function useMessages(conversationId?: number) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [buildUrl(api.conversations.getMessages.path, { id: conversationId || 0 })],
    queryFn: async () => {
      if (!conversationId) return [];
      const url = buildUrl(api.conversations.getMessages.path, { id: conversationId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch messages");
      return api.conversations.getMessages.responses[200].parse(await res.json());
    },
    enabled: !!conversationId,
  });

  const sendMutation = useMutation({
    mutationFn: async ({ id, content }: { id: number; content: string }) => {
      const url = buildUrl(api.conversations.sendMessage.path, { id });
      const res = await fetch(url, {
        method: api.conversations.sendMessage.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to send message");
      return api.conversations.sendMessage.responses[201].parse(await res.json());
    },
    onMutate: async ({ id, content }) => {
      // Optimistic update
      const msgPath = buildUrl(api.conversations.getMessages.path, { id });
      await queryClient.cancelQueries({ queryKey: [msgPath] });
      const previous = queryClient.getQueryData<MessageResponse[]>([msgPath]);
      
      const optimisticMsg: MessageResponse = {
        id: Date.now(),
        conversationId: id,
        content,
        fromMe: true,
        type: 'chat',
        mediaUrl: null,
        timestamp: new Date(),
      };

      queryClient.setQueryData([msgPath], (old: MessageResponse[] | undefined) => [...(old || []), optimisticMsg]);
      return { previous, msgPath };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData([context.msgPath], context.previous);
      }
    },
    onSettled: (data, err, variables) => {
      queryClient.invalidateQueries({
        queryKey: [buildUrl(api.conversations.getMessages.path, { id: variables.id })],
      });
    },
  });

  return {
    messages: query.data || [],
    isLoading: query.isLoading,
    sendMessage: sendMutation.mutate,
    isSending: sendMutation.isPending,
  };
}
