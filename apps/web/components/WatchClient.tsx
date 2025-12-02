'use client';

import { useState, useEffect, useMemo } from 'react';
import useAgora from '@/hooks/useAgora';
import AgoraPlayer from '@/components/AgoraPlayer';
import ProductCard from '@/components/ProductCard';
import AgoraRTC from 'agora-rtc-sdk-ng';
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

export default function WatchPage() {
    const [channel, setChannel] = useState('test');
    const [appid, setAppid] = useState('');
    const [isJoined, setIsJoined] = useState(false);
    const [activeProduct, setActiveProduct] = useState<Product | null>(null);
    const [socket, setSocket] = useState<any>(null);
    const [error, setError] = useState('');
    const [username, setUsername] = useState('');

    // Flash Sale State
    const [flashSale, setFlashSale] = useState({ isActive: false, duration: 0, discount: 0 });

    // Poll State
    const [poll, setPoll] = useState<Poll | null>(null);

    // Initialize Socket.io
    useEffect(() => {
        const newSocket = io('http://localhost:3001');
        setSocket(newSocket);

        // Generate random username for this session
        const currentUsername = `Viewer ${Math.floor(Math.random() * 1000)}`;
        setUsername(currentUsername);

        newSocket.on('connect', () => {
            console.log('Connected to socket server');
            newSocket.emit('viewer:join', { user: currentUsername });
        });

        newSocket.on('viewer:update-product', (product: Product) => {
            console.log('Received product update:', product);
            setActiveProduct(product);
        });

        newSocket.on('server:flash-sale', (payload: { duration: number; discount: number }) => {
            setFlashSale({ isActive: true, duration: payload.duration, discount: payload.discount });
        });

        newSocket.on('server:poll-start', (newPoll: Poll) => {
            setPoll(newPoll);
        });

        newSocket.on('server:poll-update', (updatedPoll: Poll) => {
            setPoll(updatedPoll);
        });

        return () => {
            newSocket.disconnect();
        };
    }, []);

    const handleVote = (index: number) => {
        if (socket) {
            socket.emit('viewer:vote', { optionIndex: index });
        }
    };

    // Helper to calculate price
    const getDisplayPrice = (priceStr: string) => {
        if (!flashSale.isActive) return priceStr;
        const price = parseFloat(priceStr.replace('$', ''));
        const discounted = price * (1 - flashSale.discount / 100);
        return `$${discounted.toFixed(2)}`;
    };

    const client = useMemo(() => {
        if (typeof window === 'undefined') return undefined;
        return AgoraRTC.createClient({ mode: 'live', codec: 'vp8' });
    }, []);

    const {
        remoteUsers,
        join,
        leave,
        setRole,
    } = useAgora(client);

    useEffect(() => {
        setAppid(process.env.NEXT_PUBLIC_AGORA_APP_ID || '');
    }, []);

    // Co-Hosting Logic
    useEffect(() => {
        if (!socket) return;

        const handleApproved = async () => {
            console.log("Co-Host approved! Switching role...");
            await setRole('host');
        };

        const handleKicked = async () => {
            console.log("Co-Host ended. Switching back...");
            await setRole('audience');
        };

        socket.on('server:approved-cohost', handleApproved);
        socket.on('server:kicked-cohost', handleKicked);

        return () => {
            socket.off('server:approved-cohost', handleApproved);
            socket.off('server:kicked-cohost', handleKicked);
        };
    }, [socket, setRole]);

    const handleJoin = async () => {
        if (!client || !appid) {
            setError('App ID is missing. Please check your .env file.');
            return;
        }
        setError('');
        try {
            await client.setClientRole('audience');
            await join(appid, channel, null);
            setIsJoined(true);
        } catch (err: any) {
            console.error('Failed to join stream:', err);
            setError(`Failed to join: ${err.message || err}`);
        }
    };

    const handleRequestJoin = () => {
        if (socket) {
            socket.emit('viewer:request-join', { user: username });
            alert("Request sent to host!");
        }
    };

    const handleLeave = async () => {
        await leave();
        setIsJoined(false);
        setError('');
    };

    const handleBuy = () => {
        if (!socket || !activeProduct) return;
        socket.emit('viewer:purchase', {
            user: username,
            productTitle: activeProduct.title
        });
    };

    return (
        <div className="relative h-screen w-full bg-black overflow-hidden flex flex-col items-center justify-center">
            {!isJoined ? (
                <div className="z-10 bg-gray-900 p-8 rounded-2xl border border-gray-800 space-y-4 w-full max-w-md">
                    <h1 className="text-2xl font-bold text-white mb-4">Join Stream</h1>

                    {error && (
                        <div className="bg-red-500/10 border border-red-500 text-red-500 p-3 rounded-lg text-sm">
                            ⚠️ {error}
                        </div>
                    )}

                    <input
                        type="text"
                        placeholder="Channel Name"
                        value={channel}
                        onChange={(e) => setChannel(e.target.value)}
                        className="w-full p-3 rounded-xl bg-black border border-gray-700 text-white focus:border-blue-500 outline-none transition"
                    />
                    {!process.env.NEXT_PUBLIC_AGORA_APP_ID && (
                        <input
                            type="text"
                            placeholder="App ID (if not in env)"
                            value={appid}
                            onChange={(e) => setAppid(e.target.value)}
                            className="w-full p-3 rounded-xl bg-black border border-gray-700 text-white focus:border-blue-500 outline-none transition"
                        />
                    )}
                    <button
                        onClick={handleJoin}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition"
                    >
                        Watch Now
                    </button>
                </div>
            ) : (
                <>
                    <Confetti socket={socket} />

                    {/* Video Layer */}
                    <div className="absolute inset-0">
                        {remoteUsers.length > 0 ? (
                            remoteUsers.map((user) => (
                                <AgoraPlayer
                                    key={user.uid}
                                    videoTrack={user.videoTrack}
                                    className="w-full h-full object-cover"
                                />
                            ))
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-500 animate-pulse">
                                Waiting for host...
                            </div>
                        )}
                    </div>

                    {/* Overlay Layer */}
                    <div className="absolute inset-0 pointer-events-none">
                        {/* Top Bar */}
                        <div className="absolute top-4 left-4 right-4 z-20 flex justify-between items-start pointer-events-auto">
                            <div className="flex items-center gap-3">
                                <div className="bg-red-600 text-white px-3 py-1 rounded text-xs font-bold animate-pulse shadow-lg">
                                    LIVE
                                </div>
                                <ViewerCount socket={socket} />
                            </div>
                            <button
                                onClick={handleRequestJoin}
                                className="bg-blue-600/80 backdrop-blur text-white px-4 py-2 rounded-full text-sm hover:bg-blue-700 transition shadow-lg mr-2"
                            >
                                ✋ Request to Join
                            </button>
                            <button
                                onClick={handleLeave}
                                className="bg-black/50 backdrop-blur text-white px-4 py-2 rounded-full text-sm hover:bg-black/70 transition"
                            >
                                ← Leave
                            </button>
                        </div>

                        {/* Chat & Hype Container */}
                        <div className="absolute bottom-4 left-4 z-20 flex items-end gap-4 pointer-events-auto">
                            <div className="w-80 h-96">
                                <Chat socket={socket} username={username} role="viewer" />
                            </div>
                            <HypeMeter socket={socket} type="viewer" />
                        </div>

                        {/* Flash Sale Overlay */}
                        <div className="pointer-events-auto">
                            <FlashSale
                                isActive={flashSale.isActive}
                                duration={flashSale.duration}
                                discount={flashSale.discount}
                                onEnd={() => setFlashSale(prev => ({ ...prev, isActive: false }))}
                            />
                        </div>

                        {/* Poll Overlay */}
                        <div className="pointer-events-auto">
                            <PollOverlay
                                poll={poll}
                                onVote={handleVote}
                                role="viewer"
                            />
                        </div>

                        {/* Product Overlay */}
                        <div className="absolute bottom-8 right-4 z-20 pointer-events-auto">
                            {activeProduct ? (
                                <div className="animate-in slide-in-from-bottom-10 fade-in duration-700">
                                    <ProductCard
                                        title={activeProduct.title}
                                        price={getDisplayPrice(activeProduct.price)}
                                        originalPrice={flashSale.isActive ? activeProduct.price : undefined}
                                        image={activeProduct.image}
                                        onBuy={handleBuy}
                                    />
                                </div>
                            ) : (
                                <div className="bg-black/50 p-4 rounded text-white">Waiting for product...</div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
