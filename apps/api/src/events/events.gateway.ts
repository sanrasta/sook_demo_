import {
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
    OnGatewayConnection,
    OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ProductsService } from '../products/products.service';
import { AiService } from '../ai/ai.service';


@WebSocketGateway({
    cors: {
        origin: '*',
    },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private currentProductId: string = '1'; // Default to first product
    private connectedClients: number = 0;

    constructor(
        private readonly productsService: ProductsService,
        private readonly aiService: AiService
    ) { }

    handleConnection(client: Socket) {
        this.connectedClients++;
        console.log(`Client connected: ${client.id}. Total: ${this.connectedClients}`);
        this.server.emit('server:viewer-count', { count: this.connectedClients });

        // Send the current product as initial state
        const initialProduct = this.productsService.getProductById(this.currentProductId);
        if (initialProduct) {
            client.emit('viewer:update-product', initialProduct);
        }
    }

    handleDisconnect(client: Socket) {
        this.connectedClients--;
        console.log(`Client disconnected: ${client.id}. Total: ${this.connectedClients}`);
        this.server.emit('server:viewer-count', { count: this.connectedClients });
    }

    @SubscribeMessage('host:change-product')
    handleProductChange(client: Socket, productId: string) {
        this.currentProductId = productId;
        const product = this.productsService.getProductById(productId);
        if (product) {
            console.log(`Host changed product to: ${product.title}`);
            this.server.emit('viewer:update-product', product);
        }
    }

    @SubscribeMessage('chat:message')
    handleChatMessage(client: Socket, payload: { user: string; text: string }) {
        console.log(`Chat: ${payload.user}: ${payload.text}`);
        this.server.emit('chat:broadcast', payload);

        // AI Processing
        const product = this.productsService.getProductById(this.currentProductId);
        if (product) {
            const aiResponse = this.aiService.processMessage(payload.text, product.title);
            if (aiResponse) {
                // Delay slightly to feel natural
                setTimeout(() => {
                    // 1. Reply in Chat
                    this.server.emit('chat:broadcast', {
                        user: 'AI Assistant 🤖',
                        text: aiResponse.text,
                        role: 'ai'
                    });

                    // 2. Update Teleprompter (Telepathic Mode)
                    if (aiResponse.teleprompter) {
                        this.server.emit('ai:teleprompter', {
                            text: aiResponse.teleprompter
                        });
                    }
                }, 1500);
            }
        }
    }

    @SubscribeMessage('viewer:purchase')
    handlePurchase(client: Socket, payload: { user: string; productTitle: string }) {
        console.log(`Purchase: ${payload.user} bought ${payload.productTitle}`);
        this.server.emit('server:shoutout', payload);
    }

    @SubscribeMessage('viewer:join')
    handleViewerJoin(client: Socket, payload: { user: string }) {
        console.log(`Viewer joined: ${payload.user}`);
        this.server.emit('server:announce', payload);
    }

    @SubscribeMessage('viewer:reaction')
    handleReaction(client: Socket, payload: { type: string }) {
        // console.log(`Reaction: ${payload.type}`); // Optional: too noisy?
        this.server.emit('server:reaction', payload);
    }

    @SubscribeMessage('host:flash-sale')
    handleFlashSale(client: Socket, payload: { duration: number; discount: number }) {
        console.log(`Flash Sale started! Duration: ${payload.duration}s, Discount: ${payload.discount}%`);
        this.server.emit('server:flash-sale', payload);
    }

    // Polls
    private currentPoll: { question: string; options: { label: string; votes: number }[] } | null = null;

    @SubscribeMessage('host:create-poll')
    handleCreatePoll(client: Socket, payload: { question: string; options: string[] }) {
        this.currentPoll = {
            question: payload.question,
            options: payload.options.map(opt => ({ label: opt, votes: 0 }))
        };
        console.log(`Poll created: ${payload.question}`);
        this.server.emit('server:poll-start', this.currentPoll);
    }

    @SubscribeMessage('viewer:vote')
    handleVote(client: Socket, payload: { optionIndex: number }) {
        if (this.currentPoll && this.currentPoll.options[payload.optionIndex]) {
            this.currentPoll.options[payload.optionIndex].votes++;
            this.server.emit('server:poll-update', this.currentPoll);
        }
    }

    // Co-Hosting
    @SubscribeMessage('viewer:request-join')
    handleJoinRequest(client: Socket, payload: { user: string }) {
        console.log(`Join request from: ${payload.user} (${client.id})`);
        // Notify host
        this.server.emit('host:guest-request', { user: payload.user, socketId: client.id });
    }

    @SubscribeMessage('host:approve-join')
    handleApproveJoin(client: Socket, payload: { socketId: string }) {
        console.log(`Host approved: ${payload.socketId}`);
        // Notify specific viewer to become host
        this.server.to(payload.socketId).emit('server:approved-cohost');
    }

    @SubscribeMessage('host:kick-guest')
    handleKickGuest(client: Socket, payload: { socketId: string }) {
        console.log(`Host kicked: ${payload.socketId}`);
        this.server.to(payload.socketId).emit('server:kicked-cohost');
    }
}
