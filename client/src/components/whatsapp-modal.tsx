import { useEffect, useState } from "react";
import { useWhatsApp } from "@/hooks/use-whatsapp";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { QrCode, RefreshCcw, WifiOff } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

export function WhatsAppModal() {
  const { status, qr, logout, isLoggingOut } = useWhatsApp();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (status === "qr" || status === "disconnected") {
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  }, [status]);

  // If we're forcing this shut, don't prevent them from seeing the rest of the app, 
  // but it's crucial for connection to work.
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md glass-panel border-border/50">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl font-display">
            {status === "qr" ? (
              <><QrCode className="w-6 h-6 text-primary" /> Scan QR Code</>
            ) : (
              <><WifiOff className="w-6 h-6 text-destructive" /> Disconnected</>
            )}
          </DialogTitle>
          <DialogDescription className="text-base">
            {status === "qr" 
              ? "Open WhatsApp on your phone and scan the QR code to connect your chatbot." 
              : "WhatsApp is currently disconnected. Please wait for reconnection or reset the session."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center justify-center p-6 space-y-6">
          {status === "qr" && qr ? (
            <div className="p-4 bg-white rounded-2xl shadow-lg ring-1 ring-black/5 animate-in fade-in zoom-in duration-300">
              <QRCodeSVG value={qr} size={250} level="H" includeMargin={true} />
            </div>
          ) : status === "disconnected" ? (
            <div className="w-32 h-32 rounded-full bg-destructive/10 flex items-center justify-center animate-pulse">
              <WifiOff className="w-12 h-12 text-destructive" />
            </div>
          ) : (
            <div className="w-32 h-32 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
          )}
        </div>

        {status === "disconnected" && (
          <div className="flex justify-end pt-4">
            <Button variant="outline" onClick={() => logout()} disabled={isLoggingOut} className="gap-2">
              <RefreshCcw className={`w-4 h-4 ${isLoggingOut ? "animate-spin" : ""}`} />
              Reset Connection
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
