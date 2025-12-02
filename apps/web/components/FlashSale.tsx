'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface FlashSaleProps {
    isActive: boolean;
    duration: number; // in seconds
    discount: number; // percentage
    onEnd: () => void;
}

export default function FlashSale({ isActive, duration, discount, onEnd }: FlashSaleProps) {
    const [timeLeft, setTimeLeft] = useState(duration);

    useEffect(() => {
        if (isActive) {
            setTimeLeft(duration);
            const timer = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [isActive, duration]);

    useEffect(() => {
        if (isActive && timeLeft === 0) {
            onEnd();
        }
    }, [isActive, timeLeft, onEnd]);

    return (
        <AnimatePresence>
            {isActive && (
                <motion.div
                    initial={{ y: -100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -100, opacity: 0 }}
                    className="absolute top-24 left-1/2 transform -translate-x-1/2 z-40 bg-gradient-to-r from-yellow-400 to-orange-500 text-black px-8 py-4 rounded-b-xl shadow-2xl border-x-4 border-b-4 border-white"
                >
                    <div className="flex flex-col items-center">
                        <h2 className="text-3xl font-black italic uppercase tracking-tighter animate-pulse">
                            ⚡ FLASH SALE ⚡
                        </h2>
                        <div className="flex items-end gap-2 mt-1">
                            <span className="text-5xl font-bold">{timeLeft}s</span>
                            <span className="text-xl font-bold mb-2">LEFT</span>
                        </div>
                        <div className="bg-black text-white px-3 py-1 rounded-full text-sm font-bold mt-2">
                            {discount}% OFF EVERYTHING
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
