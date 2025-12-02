'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface TeleprompterProps {
    talkingPoints: string[];
    productTitle: string;
    socket?: any;
}

export default function Teleprompter({ talkingPoints, productTitle, socket }: TeleprompterProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [aiOverride, setAiOverride] = useState<string | null>(null);

    // Reset when product changes
    useEffect(() => {
        setCurrentIndex(0);
        setAiOverride(null);
    }, [productTitle]);

    // Listen for AI updates (Telepathic Mode)
    useEffect(() => {
        if (!socket) return;
        const handleAiUpdate = (payload: { text: string }) => {
            setAiOverride(payload.text);
            // Clear override after 8 seconds
            setTimeout(() => setAiOverride(null), 8000);
        };
        socket.on('ai:teleprompter', handleAiUpdate);
        return () => {
            socket.off('ai:teleprompter', handleAiUpdate);
        };
    }, [socket]);

    // Cycle through talking points
    useEffect(() => {
        if (aiOverride) return; // Pause cycling if AI is speaking

        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % talkingPoints.length);
        }, 5000);

        return () => clearInterval(interval);
    }, [talkingPoints, aiOverride]);

    return (
        <div className="bg-black/50 backdrop-blur p-6 rounded-xl border border-gray-700 h-48 flex flex-col justify-center items-center text-center relative overflow-hidden">
            <div className="absolute top-2 left-4 text-xs font-bold text-blue-400 tracking-wider uppercase">
                {aiOverride ? '✨ AI SUGGESTION' : 'AI TELEPROMPTER'}
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={aiOverride || currentIndex}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5 }}
                    className={`text-2xl font-medium ${aiOverride ? 'text-yellow-300' : 'text-white'}`}
                >
                    "{aiOverride || talkingPoints[currentIndex]}"
                </motion.div>
            </AnimatePresence>

            {/* Progress Dots */}
            {!aiOverride && (
                <div className="absolute bottom-4 flex gap-2">
                    {talkingPoints.map((_, i) => (
                        <div
                            key={i}
                            className={`w-8 h-1 rounded-full transition-colors ${i === currentIndex ? 'bg-blue-500' : 'bg-gray-700'}`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
