'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

interface PollOption {
    label: string;
    votes: number;
}

export interface Poll {
    question: string;
    options: PollOption[];
}

interface PollOverlayProps {
    poll: Poll | null;
    onVote?: (index: number) => void;
    role: 'host' | 'viewer';
}

export default function PollOverlay({ poll, onVote, role }: PollOverlayProps) {
    const [hasVoted, setHasVoted] = useState(false);

    if (!poll) return null;

    const totalVotes = poll.options.reduce((acc, curr) => acc + curr.votes, 0);

    const handleVote = (index: number) => {
        if (role === 'viewer' && !hasVoted && onVote) {
            onVote(index);
            setHasVoted(true);
        }
    };

    const showResults = role === 'host' || hasVoted;

    return (
        <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className="absolute top-24 right-4 z-30 w-72 bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-white shadow-xl"
        >
            <div className="flex justify-between items-center mb-3">
                <h3 className="font-bold text-lg leading-tight">{poll.question}</h3>
                <span className="text-xs text-gray-400 bg-white/10 px-2 py-1 rounded">
                    POLL
                </span>
            </div>

            <div className="space-y-2">
                {poll.options.map((option, index) => {
                    const percentage = totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;

                    return (
                        <button
                            key={index}
                            onClick={() => handleVote(index)}
                            disabled={showResults}
                            className="relative w-full text-left h-10 rounded-lg overflow-hidden group transition-all"
                        >
                            {/* Background Bar (Results) */}
                            {showResults && (
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${percentage}%` }}
                                    className="absolute inset-y-0 left-0 bg-blue-600/50"
                                />
                            )}

                            {/* Hover Effect (Voting) */}
                            {!showResults && (
                                <div className="absolute inset-0 bg-white/5 group-hover:bg-white/10 transition-colors" />
                            )}

                            {/* Content */}
                            <div className="absolute inset-0 flex items-center justify-between px-3 z-10">
                                <span className="font-medium truncate">{option.label}</span>
                                {showResults && (
                                    <span className="text-xs font-bold">{Math.round(percentage)}%</span>
                                )}
                            </div>
                        </button>
                    );
                })}
            </div>

            <div className="mt-3 text-xs text-center text-gray-400">
                {totalVotes} votes
            </div>
        </motion.div>
    );
}
