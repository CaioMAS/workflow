import { prisma } from '../db/database';
import { Request, Response } from 'express';
import { transcribeAudio } from '../services/transcriptionService';
import { sendText, getMediaBase64 } from '../services/evolutionService';
import { processAiMessage } from '../services/aiService';
import OpenAI from 'openai';
import { Message } from 'openai/resources/conversations/conversations';



export const handleWebhook = async (req: Request, res: Response) => {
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
    let tenant = await prisma.tenant.findUnique({ where: { instance } });
    if (!tenant) {
      tenant = await prisma.tenant.create({ data: { instance } });
    }

    // 2. Process Content
    let messageContent = '';
    const messageType = data.messageType;

    if (messageType === 'conversation' || messageType === 'extendedTextMessage') {
      messageContent = data.message?.conversation || data.message?.extendedTextMessage?.text || '';
    } else if (messageType === 'audioMessage') {
      const messageId = data.key.id;
      const base64Audio = await getMediaBase64(instance, messageId);
      messageContent = await transcribeAudio(base64Audio);
    } else {
        // Ignore other types for now or handle as needed
        return res.status(200).json({ status: 'ignored_type' });
    }

    if (!messageContent) {
        return res.status(200).json({ status: 'empty_content' });
    }

    // 3. Retrieve Chat History
    const history = await prisma.message.findMany({
      where: {
        tenantId: tenant.id,
        remoteJid: remoteJid
      },
      orderBy: { createdAt: 'asc' },
      take: 20 // Limit history context
    });

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = history.map((msg) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content
    })) as OpenAI.Chat.Completions.ChatCompletionMessageParam[];

    messages.push({ role: 'user', content: messageContent });

    // 4. AI Processing
    const aiResponse = await processAiMessage(messages);

    // 5. Save History
    await prisma.message.create({
      data: {
        role: 'user',
        content: messageContent,
        remoteJid: remoteJid,
        tenantId: tenant.id
      }
    });

    await prisma.message.create({
      data: {
        role: 'assistant',
        content: aiResponse,
        remoteJid: remoteJid,
        tenantId: tenant.id
      }
    });

    // 6. Send Response
    await sendText(instance, remoteJid, aiResponse);

    res.status(200).json({ status: 'processed' });
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
