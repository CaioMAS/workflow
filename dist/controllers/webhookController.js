"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleWebhook = void 0;
const database_1 = require("../db/database");
const transcriptionService_1 = require("../services/transcriptionService");
const evolutionService_1 = require("../services/evolutionService");
const aiService_1 = require("../services/aiService");
const handleWebhook = async (req, res) => {
    try {
        const { instance, data, sender } = req.body;
        // Basic validation
        if (!instance || !data) {
            console.log('Invalid webhook payload:', req.body);
            return res.status(400).json({ error: 'Invalid payload' });
        }
        const remoteJid = data.key?.remoteJid;
        const fromMe = data.key?.fromMe;
        // Ignore messages sent by me
        if (fromMe) {
            return res.status(200).json({ status: 'ignored_from_me' });
        }
        console.log(`Received message from ${remoteJid} on instance ${instance}`);
        // 1. Get/Create Tenant
        let tenant = await database_1.prisma.tenant.findUnique({ where: { instance } });
        if (!tenant) {
            tenant = await database_1.prisma.tenant.create({ data: { instance } });
        }
        // 2. Process Content
        let messageContent = '';
        const messageType = data.messageType;
        if (messageType === 'conversation' || messageType === 'extendedTextMessage') {
            messageContent = data.message?.conversation || data.message?.extendedTextMessage?.text || '';
        }
        else if (messageType === 'audioMessage') {
            const messageId = data.key.id;
            const base64Audio = await (0, evolutionService_1.getMediaBase64)(instance, messageId);
            messageContent = await (0, transcriptionService_1.transcribeAudio)(base64Audio);
        }
        else {
            // Ignore other types for now or handle as needed
            return res.status(200).json({ status: 'ignored_type' });
        }
        if (!messageContent) {
            return res.status(200).json({ status: 'empty_content' });
        }
        // 3. Retrieve Chat History
        const history = await database_1.prisma.message.findMany({
            where: {
                tenantId: tenant.id,
                remoteJid: remoteJid
            },
            orderBy: { createdAt: 'asc' },
            take: 20 // Limit history context
        });
        const messages = history.map((msg) => ({
            role: msg.role,
            content: msg.content
        }));
        messages.push({ role: 'user', content: messageContent });
        // 4. AI Processing
        const aiResponse = await (0, aiService_1.processAiMessage)(messages);
        // 5. Save History
        await database_1.prisma.message.create({
            data: {
                role: 'user',
                content: messageContent,
                remoteJid: remoteJid,
                tenantId: tenant.id
            }
        });
        await database_1.prisma.message.create({
            data: {
                role: 'assistant',
                content: aiResponse,
                remoteJid: remoteJid,
                tenantId: tenant.id
            }
        });
        // 6. Send Response
        await (0, evolutionService_1.sendText)(instance, remoteJid, aiResponse);
        res.status(200).json({ status: 'processed' });
    }
    catch (error) {
        console.error('Error processing webhook:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.handleWebhook = handleWebhook;
