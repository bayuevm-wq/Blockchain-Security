import { useEffect, useRef, useState } from "react";
import { useScannerStore } from "@/store/useScannerStore";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/api/v1/monitor/ws";

export function useWebSocket() {
  const socketRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const addBlockEvent = useScannerStore((s) => s.addBlockEvent);
  const reconnectAttemptRef = useRef(0);
  const maxReconnectAttempts = 5;

  const connect = () => {
    try {
      const ws = new WebSocket(WS_URL);
      socketRef.current = ws;

      ws.onopen = () => {
        console.log("WebSocket connection established with scanner core.");
        setIsConnected(true);
        reconnectAttemptRef.current = 0; // Reset counter
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          
          if (payload.type === "NEW_BLOCK_EVENT") {
            const data = payload.data;
            addBlockEvent({
              id: `e-ws-${Date.now()}`,
              chain_id: data.chain_id,
              block_number: data.block_number,
              transaction_hash: data.transaction_hash,
              contract_address: data.contract_address,
              event_type: data.event_type === "contract_deployment" ? "contract_deployment" : "proxy_upgrade",
              details: data.details,
              severity_flag: data.severity_flag || "info",
              timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19)
            });
          }
        } catch (err) {
          console.error("Error parsing WebSocket packet:", err);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        if (reconnectAttemptRef.current < maxReconnectAttempts) {
          const timeout = Math.pow(2, reconnectAttemptRef.current) * 1000;
          console.log(`WebSocket disconnected. Retrying connection in ${timeout}ms...`);
          reconnectAttemptRef.current += 1;
          setTimeout(connect, timeout);
        } else {
          console.warn("WebSocket reconnection limit reached. Standalone demo mode enabled.");
        }
      };

      ws.onerror = (err) => {
        console.error("WebSocket socket error:", err);
      };
      
    } catch (err) {
      console.error("Failed to initialize WebSocket:", err);
    }
  };

  useEffect(() => {
    connect();
    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  const sendMessage = (msg: string) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(msg);
    }
  };

  return { isConnected, sendMessage };
}
