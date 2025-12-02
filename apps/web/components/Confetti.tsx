'use client';

import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Socket } from 'socket.io-client';

interface ConfettiProps {
    socket: Socket | null;
}

export default function Confetti({ socket }: ConfettiProps) {
    const [shoutout, setShoutout] = useState<string | null>(null);

    useEffect(() => {
        if (!socket) return;

        const handleShoutout = (payload: { user: string; productTitle: string }) => {
            // Trigger confetti
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#a855f7', '#3b82f6', '#ec4899'], // Purple, Blue, Pink
            });

            // Show toast
            setShoutout(`${payload.user} just bought ${payload.productTitle}! 🎉`);

            // Hide toast after 3 seconds
            setTimeout(() => setShoutout(null), 3000);
        };

        socket.on('server:shoutout', handleShoutout);

        return () => {
            socket.off('server:shoutout', handleShoutout);
        };
    }, [socket]);

    if (!shoutout) return null;

    return (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-5 duration-300">
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-full shadow-lg font-bold flex items-center gap-2">
                <span>🛍️</span>
                {shoutout}
            </div>
        </div>
    );
}
