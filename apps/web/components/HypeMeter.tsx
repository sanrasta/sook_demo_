'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Socket } from 'socket.io-client';

interface HypeMeterProps {
    socket: Socket | null;
    type?: 'viewer' | 'host';
}

interface Heart {
    id: number;
    x: number;
    color: string;
}

const COLORS = ['#ef4444', '#ec4899', '#8b5cf6', '#3b82f6']; // Red, Pink, Purple, Blue

export default function HypeMeter({ socket, type = 'viewer' }: HypeMeterProps) {
    const [hearts, setHearts] = useState<Heart[]>([]);

    const addHeart = useCallback(() => {
        const id = Date.now() + Math.random();
        const x = Math.random() * 100 - 50; // Random x offset between -50% and 50%
        const color = COLORS[Math.floor(Math.random() * COLORS.length)];

        setHearts((prev) => [...prev, { id, x, color }]);

        // Cleanup heart after animation
        setTimeout(() => {
            setHearts((prev) => prev.filter((h) => h.id !== id));
        }, 2000);
    }, []);

    // Listen for reactions
    useEffect(() => {
        if (!socket) return;

        const handleReaction = (payload: { type: string }) => {
            if (payload.type === 'heart') {
                addHeart();
            }
        };

        socket.on('server:reaction', handleReaction);
        return () => {
            socket.off('server:reaction', handleReaction);
        };
    }, [socket, addHeart]);

    const sendHeart = () => {
        if (!socket) return;
        socket.emit('viewer:reaction', { type: 'heart' });
        // Optimistically add heart
        addHeart();
    };

    return (
        <div className="relative flex flex-col items-center">
            {/* Floating Hearts Container */}
            <div className="absolute bottom-full mb-4 w-20 h-60 pointer-events-none">
                <AnimatePresence>
                    {hearts.map((heart) => (
                        <motion.div
                            key={heart.id}
                            initial={{ opacity: 1, y: 0, x: heart.x, scale: 0.5 }}
                            animate={{ opacity: 0, y: -200, scale: 1.5 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 1.5, ease: "easeOut" }}
                            className="absolute bottom-0 left-1/2 text-3xl drop-shadow-lg"
                            style={{ color: heart.color }}
                        >
                            ❤️
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {/* Button */}
            {type === 'viewer' && (
                <button
                    onClick={sendHeart}
                    className="pointer-events-auto bg-black/40 backdrop-blur p-3 rounded-full border border-white/10 text-2xl hover:bg-black/60 transition active:scale-90 shadow-xl"
                >
                    ❤️
                </button>
            )}
        </div>
    );
}
