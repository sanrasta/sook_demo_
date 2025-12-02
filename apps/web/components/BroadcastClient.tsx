'use client';

import { useState, useEffect, useMemo } from 'react';
import useAgora from '@/hooks/useAgora';
import AgoraPlayer from '@/components/AgoraPlayer';
import AgoraRTC from 'agora-rtc-sdk-ng';
import Teleprompter from '@/components/Teleprompter';
import Chat from '@/components/Chat';
import Confetti from '@/components/Confetti';
import HypeMeter from '@/components/HypeMeter';
import FlashSale from '@/components/FlashSale';
import ViewerCount from '@/components/ViewerCount';
import PollOverlay, { Poll } from '@/components/PollOverlay';
import { io } from 'socket.io-client';

interface Product {
    id: string;
    title: string;
    price: string;
    image: string;
    talkingPoints: string[];
}

export default function BroadcastClient() {
    const [channel, setChannel] = useState('test');
    const [appid, setAppid] = useState('');
    const [products, setProducts] = useState<Product[]>([]);
    const [currentProductIndex, setCurrentProductIndex] = useState(0);
    const [socket, setSocket] = useState<any>(null);
    const [error, setError] = useState('');

    // Initialize Socket.io
    useEffect(() => {
        const newSocket = io('http://localhost:3001');
        setSocket(newSocket);
        return () => {
            newSocket.close();
        };
    }, []);

    // Fetch Products
    useEffect(() => {
        fetch('http://localhost:3001/products')
            .then(res => res.json())
            .then(data => setProducts(data))
            .catch(err => console.error('Failed to fetch products', err));
    }, []);

    // Initialize Agora Client
    const client = useMemo(() => {
        if (typeof window === 'undefined') return undefined;
        return AgoraRTC.createClient({ mode: 'live', codec: 'vp8' });
    }, []);

    const {
        localVideoTrack,
        localAudioTrack,
        joinState,
        remoteUsers,
        join,
        leave,
        setRole,
    } = useAgora(client);

    useEffect(() => {
        if (process.env.NEXT_PUBLIC_AGORA_APP_ID) {
            setAppid(process.env.NEXT_PUBLIC_AGORA_APP_ID);
        }
    }, []);

    const handleStart = async () => {
        if (!client || !appid) {
            setError('App ID is missing. Please check your .env file.');
            return;
        }
        setError(''); // Clear previous errors
        try {
            await client.setClientRole('host');
            await join(appid, channel, null);
            await setRole('host');
        } catch (err: any) {
            console.error('Failed to start stream:', err);
            setError(`Failed to start: ${err.message || err}`);
        }
    };

    const handleStop = async () => {
        await leave();
    };

    const handleNextProduct = () => {
        if (products.length === 0) return;
        const nextIndex = (currentProductIndex + 1) % products.length;
        setCurrentProductIndex(nextIndex);
        const nextProduct = products[nextIndex];

        // Emit event to server
        if (socket) {
            socket.emit('host:change-product', nextProduct.id);
        }
    };

    // Flash Sale State
    const [flashSale, setFlashSale] = useState({ isActive: false, duration: 0, discount: 0 });

    // Poll State
    const [poll, setPoll] = useState<Poll | null>(null);

    // Co-Host Requests
    const [guestRequests, setGuestRequests] = useState<{ user: string; socketId: string }[]>([]);

    // TTS for new viewers
    useEffect(() => {
        if (!socket) return;
        const handleAnnounce = (payload: { user: string }) => {
            console.log('🎤 TTS Triggered for:', payload.user);
            const utterance = new SpeechSynthesisUtterance(`Hi ${payload.user}!`);
            window.speechSynthesis.speak(utterance);
        };
        const handleFlashSale = (payload: { duration: number; discount: number }) => {
            setFlashSale({ isActive: true, duration: payload.duration, discount: payload.discount });
        };

        const handlePollUpdate = (updatedPoll: Poll) => {
            setPoll(updatedPoll);
        };

        const handleGuestRequest = (request: { user: string; socketId: string }) => {
            setGuestRequests(prev => [...prev, request]);
        };

        socket.on('server:announce', handleAnnounce);
        socket.on('server:flash-sale', handleFlashSale);
        socket.on('server:poll-start', handlePollUpdate);
        socket.on('server:poll-update', handlePollUpdate);
        socket.on('host:guest-request', handleGuestRequest);

        return () => {
            socket.off('server:announce', handleAnnounce);
            socket.off('server:flash-sale', handleFlashSale);
            socket.off('server:poll-start', handlePollUpdate);
            socket.off('server:poll-update', handlePollUpdate);
            socket.off('host:guest-request', handleGuestRequest);
        };
    }, [socket]);

    const handleApproveGuest = (socketId: string) => {
        if (socket) {
            socket.emit('host:approve-join', { socketId });
            setGuestRequests(prev => prev.filter(req => req.socketId !== socketId));
        }
    };

    const testAudio = () => {
        const utterance = new SpeechSynthesisUtterance("Audio system is working!");
        window.speechSynthesis.speak(utterance);
    };

    const currentProduct = products[currentProductIndex];

    return (
        <div className="flex h-screen bg-gray-900 text-white overflow-hidden">
            <Confetti socket={socket} />
            <FlashSale
                isActive={flashSale.isActive}
                duration={flashSale.duration}
                discount={flashSale.discount}
                onEnd={() => setFlashSale(prev => ({ ...prev, isActive: false }))}
            />

            {/* Left: Controls & Teleprompter */}
            <div className="w-1/3 p-6 flex flex-col gap-6 border-r border-gray-800 bg-gray-900/50 backdrop-blur flex-shrink-0">
                <div>
                    <h1 className="text-2xl font-bold mb-2">Creator Dashboard</h1>
                </div>

                {/* Error Alert */}
                {error && (
                    <div className="bg-red-500/10 border border-red-500 text-red-500 p-4 rounded-lg text-sm">
                        ⚠️ {error}
                    </div>
                )}

                {/* Teleprompter */}
                {currentProduct && (
                    <Teleprompter
                        talkingPoints={currentProduct.talkingPoints}
                        productTitle={currentProduct.title}
                        socket={socket}
                    />
                )}

                {/* Product Timeline Controls */}
                <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
                    <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase">Current Product</h3>
                    {currentProduct ? (
                        <div className="flex items-center gap-4 mb-4">
                            <img src={currentProduct.image} alt={currentProduct.title} className="w-16 h-16 rounded-lg object-cover bg-gray-700" />
                            <div>
                                <p className="font-bold">{currentProduct.title}</p>
                                <p className="text-sm text-green-400">{currentProduct.price}</p>
                            </div>
                        </div>
                    ) : (
                        <p className="text-gray-500 mb-4">Loading products...</p>
                    )}

                    <button
                        onClick={handleNextProduct}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg transition flex items-center justify-center gap-2"
                    >
                        Next Product →
                    </button>

                    <button
                        onClick={() => {
                            if (socket) {
                                socket.emit('host:flash-sale', { duration: 30, discount: 20 });
                            }
                        }}
                        className="w-full mt-3 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-black font-bold py-3 rounded-lg transition flex items-center justify-center gap-2 animate-pulse"
                    >
                        ⚡ Start Flash Sale (30s)
                    </button>

                    <button
                        onClick={() => {
                            if (socket) {
                                const question = prompt("Poll Question:", "Blue or Red Hoodie?");
                                if (question) {
                                    socket.emit('host:create-poll', {
                                        question,
                                        options: ["Blue Hoodie 🔵", "Red Hoodie 🔴"]
                                    });
                                }
                            }
                        }}
                        className="w-full mt-3 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition flex items-center justify-center gap-2"
                    >
                        📊 Start Poll
                    </button>

                    {/* Guest Requests */}
                    {guestRequests.length > 0 && (
                        <div className="mt-4 bg-gray-800 p-4 rounded-xl border border-gray-700">
                            <h3 className="text-sm font-bold text-gray-400 mb-2 uppercase tracking-wider">Guest Requests</h3>
                            <div className="space-y-2">
                                {guestRequests.map((req) => (
                                    <div key={req.socketId} className="flex items-center justify-between bg-black/40 p-2 rounded-lg">
                                        <span className="text-sm font-medium">{req.user}</span>
                                        <button
                                            onClick={() => handleApproveGuest(req.socketId)}
                                            className="bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-1.5 rounded-full transition"
                                        >
                                            Approve
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Stream Controls */}
                <div>
                    {!joinState ? (
                        <div className="space-y-3">
                            <input
                                type="text"
                                placeholder="Channel Name"
                                value={channel}
                                onChange={(e) => setChannel(e.target.value)}
                                className="w-full p-3 rounded bg-black border border-gray-700 text-white"
                            />
                            {!process.env.NEXT_PUBLIC_AGORA_APP_ID && (
                                <input
                                    type="text"
                                    placeholder="App ID (if not in env)"
                                    value={appid}
                                    onChange={(e) => setAppid(e.target.value)}
                                    className="w-full p-3 rounded bg-black border border-gray-700 text-white"
                                />
                            )}
                            <button
                                onClick={handleStart}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition"
                            >
                                Go Live
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={handleStop}
                            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg transition"
                        >
                            End Stream
                        </button>
                    )}
                </div>
            </div>

            {/* Right: Video Preview & Chat */}
            <div className="flex-1 relative bg-black flex items-center justify-center">
                {/* Top Bar */}
                <div className="absolute top-4 left-4 z-30 flex items-center gap-3">
                    <div className="flex items-center gap-2 text-sm text-gray-400 bg-black/50 backdrop-blur px-3 py-1.5 rounded-full">
                        <div className={`w-2 h-2 rounded-full ${joinState ? 'bg-red-500 animate-pulse' : 'bg-gray-500'}`} />
                        {joinState ? 'LIVE' : 'OFFLINE'}
                    </div>
                    <ViewerCount socket={socket} />
                    <button onClick={testAudio} className="text-xs bg-gray-800 px-2 py-1 rounded hover:bg-gray-700 text-white">
                        🔊 Test Audio
                    </button>
                </div>
                {/* Video Grid */}
                <div className={`w-full h-full grid ${remoteUsers.length > 0 ? 'grid-cols-2' : 'grid-cols-1'} gap-1`}>
                    {/* Host Video (Local) */}
                    {localVideoTrack ? (
                        <div className="relative w-full h-full">
                            <AgoraPlayer videoTrack={localVideoTrack} className="w-full h-full object-cover" />
                            <div className="absolute bottom-4 left-4 bg-black/50 px-2 py-1 rounded text-xs">You (Host)</div>
                        </div>
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-500">
                            Camera Preview
                        </div>
                    )}

                    {/* Guest Videos (Remote) */}
                    {remoteUsers.map((user) => (
                        <div key={user.uid} className="relative w-full h-full">
                            <AgoraPlayer videoTrack={user.videoTrack} className="w-full h-full object-cover" />
                            <div className="absolute bottom-4 left-4 bg-black/50 px-2 py-1 rounded text-xs">Guest</div>
                        </div>
                    ))}
                </div>

                {/* Chat & Hype Container */}
                <div className="absolute bottom-4 left-4 z-20 flex items-end gap-4">
                    <div className="w-80 h-96">
                        <Chat socket={socket} username="Host" role="host" />
                    </div>
                    <HypeMeter socket={socket} type="host" />
                </div>

                {/* Poll Overlay */}
                <PollOverlay poll={poll} role="host" />
            </div>
        </div>
    );
}
