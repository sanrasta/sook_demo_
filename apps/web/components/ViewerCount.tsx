'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ViewerCountProps {
    socket: any;
}

export default function ViewerCount({ socket }: ViewerCountProps) {
    const [count, setCount] = useState(0);

    useEffect(() => {
        if (!socket) return;
        const handleUpdate = (payload: { count: number }) => {
            setCount(payload.count);
        };
        socket.on('server:viewer-count', handleUpdate);
        return () => {
            socket.off('server:viewer-count', handleUpdate);
        };
    }, [socket]);

    return (
        <div className="bg-black/40 backdrop-blur-sm border border-white/10 px-3 py-1.5 rounded-full flex items-center gap-2 text-sm font-medium text-white shadow-lg">
            <span className="text-red-500 animate-pulse">●</span>
            <AnimatePresence mode="wait">
                <motion.span
                    key={count}
                    initial={{ y: 5, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -5, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                >
                    {count}
                </motion.span>
            </AnimatePresence>
            <span className="text-gray-400 text-xs uppercase tracking-wide">Watching</span>
        </div>
    );
}
