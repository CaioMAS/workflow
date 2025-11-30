"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMediaBase64 = exports.sendText = void 0;
const axios_1 = __importDefault(require("axios"));
const sendText = async (instance, remoteJid, text) => {
    try {
        const url = `${process.env.EVOLUTION_API_URL}/message/sendText/${instance}`;
        await axios_1.default.post(url, {
            number: remoteJid,
            text: text,
            delay: 3000,
            linkPreview: false
        }, {
            headers: {
                apikey: process.env.EVOLUTION_API_KEY,
            },
        });
    }
    catch (error) {
        console.error('Error sending text message:', error);
        throw new Error('Failed to send text message');
    }
};
exports.sendText = sendText;
const getMediaBase64 = async (instance, messageId) => {
    try {
        // Note: Check the exact endpoint for your Evolution API version
        // This is based on the N8N node "get-media-base64"
        const url = `${process.env.EVOLUTION_API_URL}/chat/getBase64FromMediaMessage/${instance}`;
        const response = await axios_1.default.post(url, {
            message: {
                id: messageId
            },
            convertToMp4: false
        }, {
            headers: {
                apikey: process.env.EVOLUTION_API_KEY,
            },
        });
        return response.data.base64;
    }
    catch (error) {
        console.error('Error getting media base64:', error);
        throw new Error('Failed to get media base64');
    }
};
exports.getMediaBase64 = getMediaBase64;
