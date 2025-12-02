import { Injectable } from '@nestjs/common';

interface AiResponse {
    text: string;
    teleprompter?: string;
}

@Injectable()
export class AiService {
    processMessage(text: string, productTitle: string): AiResponse | null {
        const lowerText = text.toLowerCase();

        // Only respond to questions or mentions of "sook"
        if (!lowerText.includes('?') && !lowerText.includes('sook')) {
            return null;
        }

        // Mock Intelligence Logic
        if (lowerText.includes('price') || lowerText.includes('cost')) {
            return {
                text: `The ${productTitle} is currently on a special launch price! Grab it before it's gone. 💸`,
                teleprompter: "Mention the 20% discount ending soon!"
            };
        }

        if (lowerText.includes('material') || lowerText.includes('fabric') || lowerText.includes('made of')) {
            return {
                text: `Great question! The ${productTitle} is made from premium, eco-friendly materials designed for comfort. 🌿`,
                teleprompter: "Highlight the organic cotton blend."
            };
        }

        if (lowerText.includes('shipping') || lowerText.includes('delivery')) {
            return {
                text: "We offer free express shipping worldwide! You'll get it in 2-3 days. 🚚",
                teleprompter: "Remind them about Free Shipping."
            };
        }

        if (lowerText.includes('size') || lowerText.includes('fit')) {
            return {
                text: "It runs true to size! If you prefer a looser fit, size up. 📏",
                teleprompter: "Show the size chart or mention model's height."
            };
        }

        // Default fallback for other questions
        return {
            text: `That's an interesting question about the ${productTitle}! Let me ask the host to cover that. 🤔`,
            teleprompter: `User asked: "${text}". Answer them live!`
        };
    }
}
