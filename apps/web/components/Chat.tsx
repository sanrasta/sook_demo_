'use client';

import { useState, useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';

interface Message {
    user: string;
    text: string;
    role?: 'user' | 'ai';
}

interface ChatProps {
    socket: Socket | null;
    username: string;
    role?: 'host' | 'viewer';
}

export default function Chat({ socket, username, role = 'viewer' }: ChatProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!socket) return;

        const handleMessage = (msg: Message) => {
            setMessages((prev) => [...prev, msg]);
        };

        socket.on('chat:broadcast', handleMessage);

        return () => {
            socket.off('chat:broadcast', handleMessage);
        };
    }, [socket]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || !socket) return;

        const msg = { user: username, text: input };
        // Optimistic update
        // setMessages((prev) => [...prev, msg]); 
        // Actually, let's wait for server broadcast to avoid duplicates if we listen to our own events
        // But for responsiveness, usually we append immediately. 
        // Let's rely on server broadcast for now to keep it simple and consistent.

        socket.emit('chat:message', msg);
        setInput('');
    };

    return (
        <div className="flex flex-col h-full bg-black/30 backdrop-blur-sm rounded-xl overflow-hidden border border-white/10">
            <div className="p-4">
                <h3 className="font-bold text-white shadow-black drop-shadow-md">Live Chat</h3>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 mask-image-gradient">
                {messages.map((msg, i) => (
                    <div key={i} className={`flex flex-col ${msg.role === 'ai' ? 'items-start' : 'items-start'}`}>
                        <div className="flex items-baseline gap-2">
                            <span className={`text-xs font-bold ${msg.role === 'ai' ? 'text-purple-400' : 'text-gray-300'} drop-shadow-md`}>
                                {msg.user}
                            </span>
                            <span className="text-xs text-gray-600">
                                {/* Time could go here */}
                            </span>
                        </div>
                        <p className={`text-sm ${msg.role === 'ai' ? 'text-purple-200' : 'text-white'}`}>
                            {msg.text}
                        </p>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className="p-3">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Say something..."
                    className="w-full bg-black/40 backdrop-blur border border-white/10 rounded-full px-4 py-2 text-sm text-white focus:outline-none focus:bg-black/60 transition placeholder-gray-400"
                />
            </form>
        </div>
    );
}
