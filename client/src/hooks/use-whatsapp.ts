import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useSocket } from "./use-socket";
import { useEffect } from "react";

export function useWhatsApp() {
  const queryClient = useQueryClient();
  const { on, off } = useSocket();

  const query = useQuery({
    queryKey: [api.whatsapp.status.path],
    queryFn: async () => {
      const res = await fetch(api.whatsapp.status.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch WhatsApp status");
      return api.whatsapp.status.responses[200].parse(await res.json());
    },
  });

  useEffect(() => {
    on("whatsapp_status", (data) => {
      queryClient.setQueryData([api.whatsapp.status.path], data);
    });
    return () => off("whatsapp_status");
  }, [on, off, queryClient]);

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(api.whatsapp.logout.path, {
        method: api.whatsapp.logout.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to logout WhatsApp");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.whatsapp.status.path] });
    },
  });

  return {
    status: query.data?.status || "disconnected",
    qr: query.data?.qr,
    isLoading: query.isLoading,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
  };
}
